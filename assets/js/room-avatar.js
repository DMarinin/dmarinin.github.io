import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { AvatarAnimator } from './avatar-animation.js';

function material(color, roughness = 0.78, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function mesh(geometry, surface, parent, position = [0, 0, 0], name = '') {
  const item = new THREE.Mesh(geometry, surface);
  item.position.set(...position);
  item.castShadow = true;
  item.receiveShadow = true;
  item.name = name;
  parent.add(item);
  return item;
}

function capsule(radius, length, surface, parent, position, name = '') {
  return mesh(new THREE.CapsuleGeometry(radius, length, 4, 10), surface, parent, position, name);
}

function roundedBox(width, height, depth, radius, surface, parent, position, name = '') {
  return mesh(new RoundedBoxGeometry(width, height, depth, 2, radius), surface, parent, position, name);
}

function group(parent, position, name) {
  const item = new THREE.Group();
  item.position.set(...position);
  item.name = name;
  parent.add(item);
  return item;
}

function cylinderBetween(start, end, radius, surface, parent, name = '') {
  const a = new THREE.Vector3(...start);
  const b = new THREE.Vector3(...end);
  const direction = b.clone().sub(a);
  const item = mesh(new THREE.CylinderGeometry(radius, radius, direction.length(), 8), surface, parent, [0, 0, 0], name);
  item.position.copy(a.add(b).multiplyScalar(0.5));
  item.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  return item;
}

function makeShadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 60);
  gradient.addColorStop(0, 'rgba(0,0,0,0.58)');
  gradient.addColorStop(0.55, 'rgba(0,0,0,0.25)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

function makeFabricTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = '#1a2639';
  context.fillRect(0, 0, 128, 128);
  let seed = 17;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i += 1) {
    const shade = 36 + Math.floor(random() * 24);
    context.strokeStyle = `rgba(${shade},${shade + 12},${shade + 27},${0.08 + random() * 0.12})`;
    context.lineWidth = 0.45;
    const x = random() * 128;
    const y = random() * 128;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 3 + random() * 5, y + (random() - 0.5) * 1.5);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.anisotropy = 4;
  return texture;
}

function makeHairTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const context = canvas.getContext('2d');
  context.fillStyle = '#555b56';
  context.fillRect(0, 0, 512, 512);
  let seed = 41;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 780; i += 1) {
    const x = random() * 540 - 20;
    const y = random() * 540 - 20;
    const length = 18 + random() * 58;
    const light = 92 + Math.floor(random() * 104);
    context.strokeStyle = `rgba(${light},${light + 3},${light - 2},${0.3 + random() * 0.5})`;
    context.lineWidth = 0.65 + random() * 1.35;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + length * 0.55, y - 7, x + length, y + 12 + random() * 18);
    context.stroke();
  }
  for (let i = 0; i < 28; i += 1) {
    const x = -30 + i * 21;
    context.strokeStyle = i % 3 ? 'rgba(205,207,194,0.22)' : 'rgba(35,41,37,0.28)';
    context.lineWidth = 2 + (i % 4);
    context.beginPath();
    context.moveTo(x, -20);
    context.bezierCurveTo(x + 85, 130, x + 40, 330, x + 125, 540);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2.4, 1.2);
  texture.anisotropy = 4;
  return texture;
}

function createHeadGeometry() {
  const geometry = new THREE.SphereGeometry(0.205, 32, 24);
  const positions = geometry.attributes.position;
  const uvs = geometry.attributes.uv;
  for (let index = 0; index < uvs.count; index += 1) {
    uvs.setX(index, (uvs.getX(index) + 0.25) % 1);
  }
  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const y = positions.getY(index);
    const z = positions.getZ(index);
    const normalizedY = y / 0.205;
    const jaw = normalizedY < -0.22 ? 1 - Math.min(1, (-normalizedY - 0.22) / 0.78) * 0.15 : 1;
    const cheek = 1 + Math.max(0, 1 - Math.abs(normalizedY + 0.02) * 2.8) * 0.025;
    positions.setXYZ(
      index,
      x * 0.94 * jaw * cheek,
      y * 1.12,
      z * (normalizedY < -0.22 && z > 0 ? 0.88 : 0.93),
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

function createScalpGeometry() {
  const radius = 0.214;
  const segments = 36;
  const rings = 12;
  const vertices = [];
  const uvs = [];
  const indices = [];
  for (let ring = 0; ring <= rings; ring += 1) {
    for (let segment = 0; segment <= segments; segment += 1) {
      const u = segment / segments;
      const phi = u * Math.PI * 2;
      const frontness = Math.max(0, Math.sin(phi));
      const sidePart = Math.cos(phi);
      const thetaMax = 1.88 - frontness * 1.06 + frontness * sidePart * 0.08 + Math.cos(phi * 2) * 0.035;
      const theta = thetaMax * (ring / rings);
      const sinTheta = Math.sin(theta);
      const crown = Math.max(0, Math.cos(theta));
      const sweep = (Math.cos(phi) + 1) * 0.5;
      const lift = crown * crown * sweep * 0.022;
      vertices.push(
        -radius * Math.cos(phi) * sinTheta * 0.97 + crown * frontness * 0.008,
        radius * Math.cos(theta) * 1.08 + 0.012 + lift,
        radius * Math.sin(phi) * sinTheta * 0.94 - 0.008,
      );
      uvs.push(u, 1 - ring / rings);
    }
  }
  for (let ring = 0; ring < rings; ring += 1) {
    for (let segment = 0; segment < segments; segment += 1) {
      const a = ring * (segments + 1) + segment;
      const b = (ring + 1) * (segments + 1) + segment;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c, c, b, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createHand(surface, parent, name) {
  const hand = group(parent, [0, -0.31, 0], name);
  roundedBox(0.105, 0.12, 0.064, 0.026, surface, hand, [0, -0.04, 0], `${name}-palm`);
  for (let finger = 0; finger < 4; finger += 1) {
    const item = capsule(0.012, 0.047, surface, hand, [-0.038 + finger * 0.025, -0.125, 0.006], `${name}-finger-${finger + 1}`);
    item.rotation.z = (finger - 1.5) * 0.035;
  }
  const thumb = capsule(0.015, 0.045, surface, hand, [0.06, -0.065, 0.012], `${name}-thumb`);
  thumb.rotation.z = -0.65;
  return hand;
}

export function createAvatar() {
  const root = new THREE.Group();
  root.name = 'Dmitry — procedural portrait avatar';
  root.userData.sculptRuntime = {
    mode: 'manual-hierarchical',
    reference: 'avatar-1.webp',
    approximateHiddenSides: true,
    continuousSkinnedMesh: false,
  };
  const body = group(root, [0, 0, 0], 'body');

  const skin = material(0xc99d85, 0.88);
  const skinWarm = material(0xb9846e, 0.9);
  const blazer = material(0xffffff, 0.9, 0, { map: makeFabricTexture() });
  const blazerPlain = material(0x1b293d, 0.86);
  const lapel = material(0x24364d, 0.8, 0, { side: THREE.DoubleSide });
  const shirt = material(0x10151d, 0.96);
  const trousers = material(0x151b25, 0.92);
  const shoes = material(0x090c11, 0.48, 0.12);
  const soles = material(0x05070a, 0.85);
  const hair = material(0xffffff, 0.93, 0, { map: makeHairTexture(), side: THREE.DoubleSide });
  const hairDark = material(0x5e625e, 0.96);
  const glasses = material(0x11191d, 0.28, 0.58);
  const faceSurface = material(0xc99d85, 0.86, 0, { emissive: 0x302018, emissiveIntensity: 0.14 });
  new THREE.TextureLoader().load('./assets/img/avatar-face-atlas.webp', (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    faceSurface.map = texture;
    faceSurface.color.set(0xffffff);
    faceSurface.needsUpdate = true;
  });

  const pelvis = group(body, [0, 0.88, 0], 'pelvis');
  roundedBox(0.42, 0.23, 0.28, 0.085, trousers, pelvis, [0, 0, 0], 'trousers-pelvis');
  const chest = group(body, [0, 0.91, 0], 'chest');
  const torsoProfile = [
    new THREE.Vector2(0.215, 0), new THREE.Vector2(0.24, 0.08),
    new THREE.Vector2(0.235, 0.26), new THREE.Vector2(0.275, 0.45),
    new THREE.Vector2(0.3, 0.55), new THREE.Vector2(0.255, 0.63),
  ];
  const torso = mesh(new THREE.LatheGeometry(torsoProfile, 20), blazer, chest, [0, 0, 0], 'navy-blazer-torso');
  torso.scale.z = 0.68;

  const shirtShape = new THREE.Shape();
  shirtShape.moveTo(-0.12, 0.03);
  shirtShape.lineTo(-0.17, 0.48);
  shirtShape.quadraticCurveTo(-0.1, 0.58, 0, 0.56);
  shirtShape.quadraticCurveTo(0.1, 0.58, 0.17, 0.48);
  shirtShape.lineTo(0.12, 0.03);
  shirtShape.closePath();
  mesh(new THREE.ShapeGeometry(shirtShape), shirt, chest, [0, 0.04, 0.194], 'crew-neck-shirt');
  const collar = mesh(new THREE.TorusGeometry(0.103, 0.011, 5, 20, Math.PI), shirt, chest, [0, 0.58, 0.13], 'crew-neck-collar');
  collar.rotation.z = Math.PI;
  collar.scale.y = 0.45;

  const lapelShape = new THREE.Shape();
  lapelShape.moveTo(0, 0.53);
  lapelShape.lineTo(0.16, 0.47);
  lapelShape.lineTo(0.09, 0.28);
  lapelShape.lineTo(0.16, 0.23);
  lapelShape.lineTo(0.025, 0.02);
  lapelShape.closePath();
  const leftLapel = mesh(new THREE.ShapeGeometry(lapelShape), lapel, chest, [0.02, 0.02, 0.203], 'left-blazer-lapel');
  leftLapel.scale.x = -1;
  const rightLapel = mesh(new THREE.ShapeGeometry(lapelShape), lapel, chest, [-0.02, 0.02, 0.203], 'right-blazer-lapel');
  rightLapel.castShadow = leftLapel.castShadow = false;
  roundedBox(0.13, 0.018, 0.014, 0.004, blazerPlain, chest, [-0.18, 0.2, 0.16], 'blazer-pocket');
  mesh(new THREE.SphereGeometry(0.014, 8, 6), blazerPlain, chest, [0.045, 0.22, 0.205], 'blazer-button');

  const leftHip = group(body, [0.13, 0.91, 0], 'leftHip');
  const rightHip = group(body, [-0.13, 0.91, 0], 'rightHip');
  const legs = {};
  for (const [side, hip] of [['left', leftHip], ['right', rightHip]]) {
    capsule(0.088, 0.3, trousers, hip, [0, -0.21, 0], `${side}-thigh`);
    const knee = group(hip, [0, -0.43, 0], `${side}Knee`);
    capsule(0.073, 0.28, trousers, knee, [0, -0.2, 0], `${side}-calf`);
    const ankle = group(knee, [0, -0.39, 0], `${side}Ankle`);
    roundedBox(0.18, 0.105, 0.32, 0.045, shoes, ankle, [0, -0.035, 0.07], `${side}-shoe`);
    roundedBox(0.185, 0.025, 0.33, 0.012, soles, ankle, [0, -0.09, 0.07], `${side}-sole`);
    legs[`${side}Knee`] = knee;
    legs[`${side}Ankle`] = ankle;
  }

  const armJoints = {};
  for (const [side, sign] of [['left', 1], ['right', -1]]) {
    const shoulder = group(chest, [sign * 0.31, 0.51, 0], `${side}Shoulder`);
    mesh(new THREE.SphereGeometry(0.076, 12, 8), blazer, shoulder, [0, -0.025, 0], `${side}-shoulder-cap`);
    capsule(0.074, 0.24, blazer, shoulder, [0, -0.17, 0], `${side}-upper-arm`);
    const elbow = group(shoulder, [0, -0.34, 0], `${side}Elbow`);
    capsule(0.064, 0.22, blazer, elbow, [0, -0.155, 0], `${side}-forearm`);
    const wrist = createHand(skin, elbow, `${side}Wrist`);
    armJoints[`${side}Shoulder`] = shoulder;
    armJoints[`${side}Elbow`] = elbow;
    armJoints[`${side}Wrist`] = wrist;
  }

  const neck = group(chest, [0, 0.63, 0], 'neck');
  mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.17, 12), skinWarm, neck, [0, 0.04, 0], 'neck-volume');
  const head = group(neck, [0, 0.2, 0.012], 'head');
  mesh(createHeadGeometry(), faceSurface, head, [0, 0, 0], 'continuous-photo-head');
  const leftEar = mesh(new THREE.SphereGeometry(0.045, 10, 8), skinWarm, head, [0.185, 0, -0.005], 'left-ear');
  const rightEar = mesh(new THREE.SphereGeometry(0.045, 10, 8), skinWarm, head, [-0.185, 0, -0.005], 'right-ear');
  leftEar.scale.set(0.65, 1.05, 0.55);
  rightEar.scale.copy(leftEar.scale);
  const nose = mesh(new THREE.SphereGeometry(0.018, 12, 8), skin, head, [0, -0.022, 0.186], 'nose-volume');
  nose.scale.set(0.7, 1.1, 0.9);

  mesh(createScalpGeometry(), hair, head, [0, 0, 0], 'continuous-scalp-shell');
  const sideburnLeft = capsule(0.018, 0.07, hairDark, head, [0.18, 0.035, -0.005], 'left-sideburn');
  const sideburnRight = capsule(0.018, 0.07, hairDark, head, [-0.18, 0.035, -0.005], 'right-sideburn');
  sideburnLeft.rotation.z = -0.08;
  sideburnRight.rotation.z = 0.08;

  cylinderBetween([0.156, 0.055, 0.19], [0.188, 0.05, 0.015], 0.005, glasses, head, 'left-glasses-temple');
  cylinderBetween([-0.156, 0.055, 0.19], [-0.188, 0.05, 0.015], 0.005, glasses, head, 'right-glasses-temple');
  roundedBox(0.022, 0.025, 0.012, 0.004, material(0x8a999f, 0.32, 0.6), head, [0.153, 0.056, 0.198], 'left-glasses-hinge');
  roundedBox(0.022, 0.025, 0.012, 0.004, material(0x8a999f, 0.32, 0.6), head, [-0.153, 0.056, 0.198], 'right-glasses-hinge');

  const eyelids = [];
  for (const x of [-0.071, 0.071]) {
    const eyelid = mesh(new THREE.SphereGeometry(0.032, 12, 8), skin, head, [x, 0.037, 0.193], x > 0 ? 'left-eyelid' : 'right-eyelid');
    eyelid.scale.set(0.95, 0.025, 0.09);
    eyelid.castShadow = false;
    eyelids.push(eyelid);
  }

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.05, 1.05),
    new THREE.MeshBasicMaterial({ map: makeShadowTexture(), transparent: true, depthWrite: false, opacity: 0.78 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  shadow.name = 'avatar-contact-shadow';
  root.add(shadow);

  const joints = {
    body, pelvis, chest, neck, head,
    leftHip, rightHip,
    leftKnee: legs.leftKnee, rightKnee: legs.rightKnee,
    leftAnkle: legs.leftAnkle, rightAnkle: legs.rightAnkle,
    ...armJoints,
  };
  const animator = new AvatarAnimator(root, joints, eyelids);

  return {
    root,
    joints,
    playAction: (name) => animator.playAction(name),
    stopAction: () => animator.stopAction(),
    triggerBlink: () => animator.triggerBlink(),
    update: (delta, elapsed, walking, reducedMotion = false) => animator.update(delta, elapsed, walking, reducedMotion),
    getState: () => animator.getState(),
  };
}
