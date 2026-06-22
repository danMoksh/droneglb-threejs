import fs from 'fs';

const buffer = fs.readFileSync('public/dronew.glb');
const magic = buffer.toString('utf8', 0, 4);
if (magic === 'glTF') {
  const jsonChunkLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.toString('utf8', 20, 20 + jsonChunkLength));
  
  // check accessor min/max for the first few meshes to see if they are offset
  const posAccessors = json.meshes.slice(0, 5).map(m => m.primitives[0].attributes.POSITION);
  posAccessors.forEach(acc => {
    const accessor = json.accessors[acc];
    console.log("Min:", accessor.min, "Max:", accessor.max);
    console.log("Center:", accessor.min.map((v, i) => (v + accessor.max[i]) / 2));
  });
}
