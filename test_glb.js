import fs from 'fs';

// Node.js script to parse GLB structure
// We can just look at the JSON chunk of the GLB
const buffer = fs.readFileSync('public/dronew.glb');
const magic = buffer.toString('utf8', 0, 4);
if (magic === 'glTF') {
  const version = buffer.readUInt32LE(4);
  const length = buffer.readUInt32LE(8);
  const jsonChunkLength = buffer.readUInt32LE(12);
  const jsonChunkType = buffer.toString('utf8', 16, 20);
  if (jsonChunkType === 'JSON') {
    const json = JSON.parse(buffer.toString('utf8', 20, 20 + jsonChunkLength));
    console.log("Nodes count:", json.nodes ? json.nodes.length : 0);
    console.log("Meshes count:", json.meshes ? json.meshes.length : 0);
    const meshesWithPos = json.nodes.filter(n => n.mesh !== undefined && (n.translation || n.matrix)).length;
    console.log("Nodes with mesh and transform:", meshesWithPos);
  }
}
