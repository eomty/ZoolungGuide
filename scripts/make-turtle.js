// 임시 3D 거북이 만들기 (로우폴리). 진짜 모델이 나오면 public/models/turtle.glb 파일만 바꾸면 된다.
// 실행: npm run turtle  →  public/models/turtle.glb 생성
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// ── 부품 만들기 (색별로 모은다) ──
const parts = { shell: [], rim: [], skin: [], eye: [], plate: [] };

function add(group, geometry, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scale)
  );
  const g = geometry.toNonIndexed(); // 면마다 각진 느낌(로우폴리)
  g.deleteAttribute('uv');
  g.applyMatrix4(m);
  parts[group].push(g);
}

// 등껍질 (반구를 납작하게)
add('shell', new THREE.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), { pos: [0, 0.05, 0], scale: [1.15, 0.75, 1.4] });
// 등껍질 가장자리
add('rim', new THREE.CylinderGeometry(1.22, 1.15, 0.18, 12), { pos: [0, 0.02, 0], scale: [1, 1, 1.22] });
// 등껍질 무늬 (육각 판)
add('plate', new THREE.CylinderGeometry(0.34, 0.34, 0.08, 6), { pos: [0, 0.78, 0], scale: [1, 1, 1.2] });
for (const [x, z, rx, rz] of [[0.55, 0.5, 0.55, -0.55], [-0.55, 0.5, 0.55, 0.55], [0.55, -0.5, -0.55, -0.55], [-0.55, -0.5, -0.55, 0.55]]) {
  add('plate', new THREE.CylinderGeometry(0.28, 0.28, 0.08, 6), { pos: [x, 0.58, z * 1.1], rot: [rx * 0.8, 0, rz * 0.8] });
}
// 배 (아래쪽)
add('rim', new THREE.SphereGeometry(1, 10, 4), { pos: [0, -0.02, 0], scale: [1.05, 0.28, 1.3] });
// 머리와 목
add('skin', new THREE.SphereGeometry(0.42, 10, 8), { pos: [0, 0.32, 1.78] });
add('skin', new THREE.CylinderGeometry(0.24, 0.3, 0.5, 8), { pos: [0, 0.18, 1.4], rot: [Math.PI / 2.6, 0, 0] });
// 눈
add('eye', new THREE.SphereGeometry(0.08, 8, 6), { pos: [0.22, 0.44, 2.1] });
add('eye', new THREE.SphereGeometry(0.08, 8, 6), { pos: [-0.22, 0.44, 2.1] });
// 다리 4개
for (const [x, z] of [[0.95, 0.85], [-0.95, 0.85], [0.95, -0.85], [-0.95, -0.85]]) {
  add('skin', new THREE.SphereGeometry(0.32, 8, 6), { pos: [x, -0.12, z], scale: [1.2, 0.6, 1] });
}
// 꼬리
add('skin', new THREE.ConeGeometry(0.14, 0.45, 6), { pos: [0, -0.02, -1.72], rot: [-Math.PI / 2, 0, 0] });

// ── glTF(glb) 파일로 쓰기 ──
const COLORS = { shell: '#5E8C4A', rim: '#46703A', plate: '#7FA862', skin: '#A5C47F', eye: '#1D2A22' };
const toLinear = (c) => new THREE.Color(c).convertSRGBToLinear();

const bins = [];
let offset = 0;
const gltf = {
  asset: { version: '2.0', generator: 'jureong-guide make-turtle.js' },
  scene: 0,
  scenes: [{ nodes: [0] }],
  nodes: [{ name: 'turtle', children: [] }],
  meshes: [],
  materials: [],
  accessors: [],
  bufferViews: [],
  buffers: [],
};

function pushView(array, target) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  gltf.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target });
  bins.push(bytes);
  offset += bytes.length;
  const pad = (4 - (offset % 4)) % 4;
  if (pad) {
    bins.push(Buffer.alloc(pad));
    offset += pad;
  }
  return gltf.bufferViews.length - 1;
}

for (const [name, geoms] of Object.entries(parts)) {
  const g = mergeGeometries(geoms);
  g.computeVertexNormals();
  const posArr = g.getAttribute('position').array;
  const norArr = g.getAttribute('normal').array;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;

  const posView = pushView(new Float32Array(posArr), 34962);
  const norView = pushView(new Float32Array(norArr), 34962);
  const count = posArr.length / 3;
  gltf.accessors.push({ bufferView: posView, componentType: 5126, count, type: 'VEC3', min: [min.x, min.y, min.z], max: [max.x, max.y, max.z] });
  gltf.accessors.push({ bufferView: norView, componentType: 5126, count, type: 'VEC3' });

  const c = toLinear(COLORS[name]);
  gltf.materials.push({
    name,
    pbrMetallicRoughness: { baseColorFactor: [c.r, c.g, c.b, 1], metallicFactor: 0, roughnessFactor: name === 'eye' ? 0.3 : 0.85 },
  });
  const a = gltf.accessors.length;
  gltf.meshes.push({ name, primitives: [{ attributes: { POSITION: a - 2, NORMAL: a - 1 }, material: gltf.materials.length - 1 }] });
  gltf.nodes.push({ name, mesh: gltf.meshes.length - 1 });
  gltf.nodes[0].children.push(gltf.nodes.length - 1);
}

const bin = Buffer.concat(bins);
gltf.buffers.push({ byteLength: bin.length });

let json = Buffer.from(JSON.stringify(gltf));
json = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 0x20)]);
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0); // 'glTF'
header.writeUInt32LE(2, 4);
header.writeUInt32LE(12 + 8 + json.length + 8 + bin.length, 8);
const jsonHead = Buffer.alloc(8);
jsonHead.writeUInt32LE(json.length, 0);
jsonHead.writeUInt32LE(0x4e4f534a, 4); // 'JSON'
const binHead = Buffer.alloc(8);
binHead.writeUInt32LE(bin.length, 0);
binHead.writeUInt32LE(0x004e4942, 4); // 'BIN'

const outDir = path.join(root, 'public/models');
fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'turtle.glb');
fs.writeFileSync(out, Buffer.concat([header, jsonHead, json, binHead, bin]));
console.log(`임시 거북이 → public/models/turtle.glb (${(fs.statSync(out).size / 1024).toFixed(1)}KB)`);
