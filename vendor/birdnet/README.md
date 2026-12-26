# The bird and animal sound model

`adk.tflite` is BirdNET 2.4, cut down to the 262 sounds listed in `data/naturesounds.js` and stored at half precision.
Changed by `tools/build-sound-model.py`; every kept sound scores the same as in the full model.

BirdNET: Kahl, S., Wood, C. M., Eibl, M., & Klinck, H. (2021), Ecological Informatics 61, 101236. K. Lisa Yang Center for
Conservation Bioacoustics (Cornell Lab of Ornithology) and Chemnitz University of Technology.
License of the model and of this cut-down copy: [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
(credit it, no commercial use, share changes under the same terms).
