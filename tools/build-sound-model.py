# Makes the bird and animal sound files the app uses (js/naturesound.js) from BirdNET 2.4:
#   vendor/birdnet/adk.tflite   the sound model, cut down to the kinds listed here and stored at half precision (52 MB -> ~13 MB)
#   data/naturesounds.js        their names, in the model's order, and how likely each bird is in each week of the year
# Only the last layer is cut: each kind's score is the same number the full model gives (checked at the end).
# Run: python3 -m venv v && v/bin/pip install ai-edge-litert ai-edge-quantizer
#      then unzip the birdnetlib 0.18.1 wheel from PyPI and: v/bin/python tools/build-sound-model.py <folder birdnetlib/models/analyzer>
# BirdNET is by the K. Lisa Yang Center for Conservation Bioacoustics (Cornell) and Chemnitz University of Technology, CC BY-NC-SA 4.0.
import json, os, sys
import numpy as np
from ai_edge_litert import schema_py_generated as fb
from ai_edge_litert.interpreter import Interpreter
import flatbuffers

SRC = sys.argv[1]
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FULL = os.path.join(SRC, "BirdNET_GLOBAL_6K_V2.4_Model_FP32.tflite")
PLACE = os.path.join(SRC, "BirdNET_GLOBAL_6K_V2.4_MData_Model_V2_FP16.tflite")
labels = [x.split("_") for x in open(os.path.join(SRC, "BirdNET_GLOBAL_6K_V2.4_Labels.txt"), encoding="utf8").read().split("\n") if x]
name = [x[1] for x in labels]

# Birds: BirdNET's own place model, asked at 24 points across the High Peaks for all 48 weeks it knows (4 a month).
LIKELY = 0.02
# Forest birds it scores lower than that here (few people report them), kept by hand.
ALSO = ["Bicknell's Thrush", "Gray-cheeked Thrush", "Black-backed Woodpecker", "American Three-toed Woodpecker", "Spruce Grouse", "Great Horned Owl",
        "Eastern Screech-Owl", "Long-eared Owl", "Northern Saw-whet Owl", "Northern Goshawk", "Eastern Whip-poor-will", "Golden Eagle", "Vesper Sparrow", "Sedge Wren"]
# The place model knows birds only. These are the other New York animals the sound model knows (no moose, bear, fox or porcupine in it).
FROGS = ["Spring Peeper", "Wood Frog", "Green Frog", "American Bullfrog", "Pickerel Frog", "Gray Treefrog", "American Toad"]
MAMMALS = ["Coyote", "White-tailed Deer", "Red Squirrel", "Eastern Chipmunk", "Eastern Gray Squirrel", "Dog"]
# Sounds that aren't wildlife: kept so the app can tell them apart from an animal.
NOT = ["Human vocal", "Human non-vocal", "Human whistle", "Engine", "Siren", "Gun", "Fireworks", "Power tools", "Environmental", "Noise"]

it = Interpreter(PLACE); it.allocate_tensors()
a, o = it.get_input_details()[0]["index"], it.get_output_details()[0]["index"]
weeks = np.zeros((48, len(name)), np.float32)
for w in range(48):
    for lat in (43.9, 44.0, 44.1, 44.2, 44.3, 44.4):
        for lon in (-74.3, -74.1, -73.9, -73.7):
            it.set_tensor(a, np.array([[lat, lon, w + 1]], np.float32)); it.invoke()
            weeks[w] = np.maximum(weeks[w], it.get_tensor(o)[0])
for n in ALSO + FROGS + MAMMALS + NOT: assert name.count(n) == 1, n
animals = set(FROGS + MAMMALS + NOT)
keep = [k for k in range(len(name)) if weeks[:, k].max() >= LIKELY or name[k] in ALSO or name[k] in animals]

# Cut the last layer (weights: kinds x 1024) down to the kinds kept.
m = fb.ModelT.InitFromObj(fb.Model.GetRootAs(open(FULL, "rb").read(), 0))
g = m.subgraphs[0]; TOTAL = len(name); cut = 0
last = [op for op in g.operators if g.outputs[0] in op.outputs][0]
for t in list(last.inputs) + list(last.outputs):
    if t < 0: continue
    T = g.tensors[t]; shape = list(T.shape)
    if TOTAL not in shape: continue
    data = m.buffers[T.buffer].data
    if data is not None and len(data):
        arr = np.frombuffer(np.asarray(data, np.uint8).tobytes(), np.float32).reshape(shape)
        assert shape[0] == TOTAL
        b = fb.BufferT(); b.data = np.frombuffer(arr[keep].tobytes(), np.uint8); m.buffers.append(b); T.buffer = len(m.buffers) - 1; cut += 1
    T.shape = [len(keep) if s == TOTAL else s for s in shape]
    if T.shapeSignature is not None: T.shapeSignature = [len(keep) if s == TOTAL else s for s in T.shapeSignature]
assert cut, "last layer not found"
used = {T.buffer for s in m.subgraphs for T in s.tensors} | {x.buffer for x in (m.metadata or [])}
for k, b in enumerate(m.buffers):
    if k and k not in used: b.data = None
bld = flatbuffers.Builder(1 << 20); bld.Finish(m.Pack(bld), b"TFL3")
os.makedirs(os.path.join(ROOT, "vendor/birdnet"), exist_ok=True)
tmp, out = "/tmp/adk-fp32.tflite", os.path.join(ROOT, "vendor/birdnet/adk.tflite")
open(tmp, "wb").write(bytes(bld.Output()))

from ai_edge_quantizer import qtyping, quantizer
q = quantizer.Quantizer(tmp)
half = qtyping.OpQuantizationConfig(compute_precision=qtyping.ComputePrecision.FLOAT, explicit_dequantize=True,
    weight_tensor_config=qtyping.TensorQuantizationConfig(num_bits=16, dtype=qtyping.TensorDataType.FLOAT))
for op in (qtyping.TFLOperationName.CONV_2D, qtyping.TFLOperationName.DEPTHWISE_CONV_2D, qtyping.TFLOperationName.FULLY_CONNECTED):
    q.update_quantization_recipe(regex=".*", operation_name=op, op_config=half, algorithm_key="float_casting")
if os.path.exists(out): os.remove(out)
q.quantize().export_model(out)

def run(path, x):
    i = Interpreter(path); i.allocate_tensors(); i.set_tensor(i.get_input_details()[0]["index"], x); i.invoke()
    return i.get_tensor(i.get_output_details()[0]["index"])[0]
rng = np.random.default_rng(1); t = np.arange(144000) / 48000
for x in (rng.normal(0, .1, 144000), .3 * np.sin(2 * np.pi * (3000 + 1500 * np.sin(12 * t)) * t)):
    x = x.astype(np.float32)[None]; full, small = run(FULL, x)[keep], run(out, x)
    print("largest score difference:", float(np.abs(1 / (1 + np.exp(-full)) - 1 / (1 + np.exp(-small))).max()))

rows = []
for k in keep:
    n = name[k]; kind = "frog" if n in FROGS else "mammal" if n in MAMMALS else "not" if n in NOT else "bird"
    # one letter per week: how likely, a = not expected ... z = near certain; "" = not known
    rows.append([n, labels[k][0], kind, "" if kind != "bird" or n in ALSO else "".join(chr(97 + min(25, int(round(25 * float(v) ** .5)))) for v in weeks[:, k])])
with open(os.path.join(ROOT, "data/naturesounds.js"), "w", encoding="utf8") as f:
    f.write('// @ts-check\n// SOUNDS the app can name, in the order of vendor/birdnet/adk.tflite. Made by tools/build-sound-model.py; don\'t edit by hand.\n'
            '// [name, scientific name, kind, weeks]: weeks = 48 letters, 4 a month, how likely the bird is in the High Peaks (a = not expected, z = near certain); "" = no yearly pattern known.\n'
            '// From BirdNET 2.4 (Cornell Lab of Ornithology and Chemnitz University of Technology), CC BY-NC-SA 4.0.\n'
            '/** @type {[string, string, "bird" | "frog" | "mammal" | "not", string][]} */\nvar NATURE_SOUNDS = [\n' + ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in rows) + "\n];\n")
print(len(keep), "kinds,", round(os.path.getsize(out) / 1e6, 1), "MB")
