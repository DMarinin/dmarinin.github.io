import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAvatar } from './room-avatar.js';

const ICE = 0x8ab4f8;
const ROOM_BOUNDS = { minX: -5.55, maxX: 5.55, minZ: -4.5, maxZ: 4.5 };
const UP = new THREE.Vector3(0, 1, 0);
const ZONE_ACTIONS = {
  cases: 'inspect',
  about: 'present',
  leadership: 'review',
  skills: 'type',
  experience: 'point',
  contacts: 'wave',
};
const MOVE_KEYS = {
  w: 'w', a: 'a', s: 's', d: 'd',
  ц: 'w', ф: 'a', ы: 's', в: 'd',
  arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd',
};

function surface(color, roughness = 0.76, metalness = 0.04, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function addMesh(parent, geometry, material, position = [0, 0, 0], rotation = null) {
  const item = new THREE.Mesh(geometry, material);
  item.position.set(...position);
  if (rotation) item.rotation.set(...rotation);
  item.castShadow = true;
  item.receiveShadow = true;
  parent.add(item);
  return item;
}

function box(parent, size, position, material, radius = 0.025, rotation = null) {
  const [width, height, depth] = size;
  const geometry = radius > 0
    ? new RoundedBoxGeometry(width, height, depth, 2, Math.min(radius, width / 2, height / 2, depth / 2))
    : new THREE.BoxGeometry(width, height, depth);
  return addMesh(parent, geometry, material, position, rotation);
}

function cylinder(parent, radiusTop, radiusBottom, height, position, material, segments = 16) {
  return addMesh(parent, new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), material, position);
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  draw(context, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeInterfaceTexture(variant = 'dashboard') {
  return canvasTexture(640, 400, (ctx, width, height) => {
    ctx.fillStyle = '#09101a';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#111d2c';
    ctx.fillRect(0, 0, width, 48);
    ctx.fillStyle = '#8ab4f8';
    ctx.fillRect(28, 21, 54, 5);
    ctx.fillStyle = '#33445a';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(390 + i * 48, 21, 30, 4);
    ctx.fillStyle = '#0e1724';
    ctx.fillRect(0, 48, 128, height - 48);
    for (let i = 0; i < 7; i += 1) {
      ctx.fillStyle = i === 1 ? '#263d5c' : '#182333';
      ctx.fillRect(22, 80 + i * 38, 82, 8);
    }
    if (variant === 'review') {
      const cards = [[158, 82, 204, 125], [386, 82, 204, 125], [158, 232, 432, 116]];
      cards.forEach(([x, y, w, h], index) => {
        ctx.fillStyle = '#121f2f';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = index === 2 ? '#42668f' : '#29415e';
        ctx.fillRect(x + 18, y + 18, w - 36, 8);
        ctx.fillStyle = '#25364a';
        for (let row = 0; row < 3; row += 1) ctx.fillRect(x + 18, y + 44 + row * 18, (w - 50) * (0.85 - row * 0.13), 5);
      });
      ctx.strokeStyle = '#8ab4f8';
      ctx.lineWidth = 2;
      ctx.strokeRect(379, 75, 218, 139);
    } else {
      ctx.fillStyle = '#132135';
      ctx.fillRect(158, 82, 270, 128);
      ctx.strokeStyle = '#8ab4f8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      const points = [[176, 184], [213, 158], [251, 170], [292, 112], [335, 140], [398, 100]];
      points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
      ctx.fillStyle = '#132135';
      ctx.fillRect(451, 82, 139, 128);
      for (let i = 0; i < 4; i += 1) {
        ctx.fillStyle = i === 0 ? '#8ab4f8' : '#2c4058';
        ctx.fillRect(471, 102 + i * 24, 84 - i * 9, 7);
      }
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = '#111d2c';
        ctx.fillRect(158 + i * 149, 234, 132, 112);
        ctx.fillStyle = i === 0 ? '#8ab4f8' : '#324a65';
        ctx.fillRect(176 + i * 149, 254, 54, 18);
        ctx.fillStyle = '#26394f';
        ctx.fillRect(176 + i * 149, 290, 91, 6);
        ctx.fillRect(176 + i * 149, 308, 68, 6);
      }
    }
  });
}

function makeLabelTexture(title, subtitle = '') {
  return canvasTexture(512, 128, (ctx, width, height) => {
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#dce8f8';
    ctx.font = '500 38px Manrope, Arial, sans-serif';
    ctx.fillText(title, width / 2, subtitle ? 55 : 73);
    if (subtitle) {
      ctx.fillStyle = '#7891b1';
      ctx.font = '400 18px monospace';
      ctx.fillText(subtitle, width / 2, 92);
    }
  });
}

function makeFloorMarkTexture() {
  return canvasTexture(512, 512, (ctx, width, height) => {
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(138,180,248,0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(256, 256, 205, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,218,240,0.14)';
    ctx.textAlign = 'center';
    ctx.font = '300 138px Manrope, Arial, sans-serif';
    ctx.fillText('DM', 256, 280);
    ctx.fillStyle = 'rgba(138,180,248,0.2)';
    ctx.font = '18px monospace';
    ctx.fillText('DESIGN ROOM / 2026', 256, 330);
  });
}

function makeWindowTexture() {
  return canvasTexture(512, 320, (ctx, width, height) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#101c2b');
    gradient.addColorStop(1, '#070c13');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    const buildings = [
      [0, 150, 85, 170], [72, 105, 93, 215], [155, 175, 62, 145],
      [210, 80, 112, 240], [310, 142, 80, 178], [380, 115, 132, 205],
    ];
    buildings.forEach(([x, y, w, h], buildingIndex) => {
      ctx.fillStyle = buildingIndex % 2 ? '#0a111b' : '#0c1420';
      ctx.fillRect(x, y, w, h);
      for (let row = 0; row < 7; row += 1) {
        for (let col = 0; col < Math.floor(w / 20); col += 1) {
          if ((row * 7 + col * 3 + buildingIndex) % 4 === 0) {
            ctx.fillStyle = (row + col) % 3 ? 'rgba(138,180,248,0.18)' : 'rgba(224,230,214,0.2)';
            ctx.fillRect(x + 9 + col * 20, y + 15 + row * 27, 5, 8);
          }
        }
      }
    });
  });
}

export class RoomScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.reducedMotion = Boolean(callbacks.reducedMotion);
    this.zones = new Map();
    this.hitboxes = [];
    this.obstacles = [];
    this.path = [];
    this.pathIndex = 0;
    this.walking = false;
    this.faceTarget = null;
    this.activeZone = null;
    this.hoveredZone = null;
    this.keys = new Set();
    this.pointerStart = null;
    this.lastTime = 0;
    this.lastRenderTime = 0;
    this.performanceTime = 0;
    this.performanceFrames = 0;
    this.qualityScale = 1;
    this.elapsed = 0;
    this.disposed = false;
    this.ready = false;
    this.defaultZoom = window.innerWidth <= 820 ? 1.12 : 1;
    this.tempVector = new THREE.Vector3();
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.hotspotElements = new Map(
      [...document.querySelectorAll('[data-hotspot]')].map((element) => [element.dataset.hotspot, element]),
    );
  }

  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07080b);
    this.scene.fog = new THREE.Fog(0x07080b, 20, 38);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.basePixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth < 820 ? 1.35 : 1.5);
    this.renderer.setPixelRatio(this.basePixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.setAttribute('aria-label', '3D-комната с интерактивными рабочими зонами');
    this.container.appendChild(this.renderer.domElement);

    this.camera = new THREE.OrthographicCamera(-8, 8, 6, -6, 0.1, 80);
    this.camera.position.set(11.5, 13.2, 16.5);
    this.camera.lookAt(0, 0.75, 0);
    this.camera.zoom = this.defaultZoom;

    this.createLights();
    this.createRoom();
    this.createZones();
    this.createDecor();

    this.avatar = createAvatar();
    this.avatar.root.position.set(0, 0, 2.15);
    this.avatar.root.rotation.y = -0.18;
    this.avatar.root.traverse((item) => { if (item.isMesh) item.castShadow = false; });
    this.scene.add(this.avatar.root);
    this.avatarHitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 2.05, 0.72),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    this.avatarHitbox.position.set(0, 1.0, 0);
    this.avatarHitbox.userData.isAvatar = true;
    this.avatar.root.add(this.avatarHitbox);
    this.hitboxes.push(this.avatarHitbox);

    this.destination = new THREE.Mesh(
      new THREE.RingGeometry(0.27, 0.33, 36),
      new THREE.MeshBasicMaterial({ color: ICE, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.destination.rotation.x = -Math.PI / 2;
    this.destination.position.y = 0.025;
    this.scene.add(this.destination);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.container.parentElement);
    this.resize();
    this.bindEvents();

    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.setAnimationLoop((time) => this.animate(time));
    this.ready = true;
    requestAnimationFrame(() => this.callbacks.onReady?.());
    return this;
  }

  createLights() {
    const hemisphere = new THREE.HemisphereLight(0xdbe8ff, 0x080a10, 1.45);
    this.scene.add(hemisphere);

    const key = new THREE.DirectionalLight(0xe0ebff, 2.35);
    key.position.set(4, 11, 8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 9;
    key.shadow.camera.bottom = -9;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 30;
    key.shadow.bias = -0.00035;
    key.shadow.normalBias = 0.025;
    this.scene.add(key);

    const archiveGlow = new THREE.PointLight(ICE, 12, 7, 2);
    archiveGlow.position.set(1.4, 2.5, -3.4);
    this.scene.add(archiveGlow);
    const deskGlow = new THREE.PointLight(0xb9d2ff, 8, 5.5, 2);
    deskGlow.position.set(4, 2.5, 0.2);
    this.scene.add(deskGlow);
    const frontFill = new THREE.PointLight(0xdde7f7, 7, 7, 2);
    frontFill.position.set(-1.5, 3.5, 4.2);
    this.scene.add(frontFill);
  }

  createRoom() {
    const floorMaterial = surface(0x11151d, 0.9, 0.03);
    const baseMaterial = surface(0x090c12, 0.72, 0.15);
    const wallMaterial = surface(0x111620, 0.86, 0.02);
    const trimMaterial = surface(0x202a38, 0.58, 0.22);

    box(this.scene, [12.35, 0.28, 10.35], [0, -0.17, 0], baseMaterial, 0.09);
    box(this.scene, [12, 0.08, 10], [0, -0.01, 0], floorMaterial, 0.035);

    const gridPoints = [];
    for (let x = -5; x <= 5; x += 1) gridPoints.push(x, 0.038, -5, x, 0.038, 5);
    for (let z = -4; z <= 4; z += 1) gridPoints.push(-6, 0.038, z, 6, 0.038, z);
    const gridGeometry = new THREE.BufferGeometry();
    gridGeometry.setAttribute('position', new THREE.Float32BufferAttribute(gridPoints, 3));
    const grid = new THREE.LineSegments(gridGeometry, new THREE.LineBasicMaterial({ color: 0x344054, transparent: true, opacity: 0.16 }));
    this.scene.add(grid);

    this.floor = addMesh(this.scene, new THREE.PlaneGeometry(12, 10), new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide }), [0, 0.045, 0], [-Math.PI / 2, 0, 0]);
    this.floor.userData.isFloor = true;

    box(this.scene, [12.25, 3.25, 0.18], [0, 1.58, -5.08], wallMaterial, 0.03);
    box(this.scene, [0.18, 3.25, 10.2], [-6.08, 1.58, 0], wallMaterial, 0.03);
    box(this.scene, [12.25, 0.07, 0.23], [0, 3.22, -5.06], trimMaterial, 0.015);
    box(this.scene, [0.23, 0.07, 10.2], [-6.06, 3.22, 0], trimMaterial, 0.015);

    for (let x = -5.8; x < 6; x += 1.45) {
      box(this.scene, [0.018, 3.0, 0.012], [x, 1.57, -4.978], trimMaterial, 0);
    }
    for (let z = -4.7; z < 5; z += 1.55) {
      box(this.scene, [0.012, 3.0, 0.018], [-5.978, 1.57, z], trimMaterial, 0);
    }

    const windowFrame = surface(0x222d3a, 0.45, 0.42);
    const windowMaterial = new THREE.MeshBasicMaterial({ map: makeWindowTexture() });
    addMesh(this.scene, new THREE.PlaneGeometry(2.75, 1.55), windowMaterial, [-5.965, 1.9, 2.15], [0, Math.PI / 2, 0]);
    box(this.scene, [0.11, 1.75, 0.08], [-5.91, 1.9, 0.74], windowFrame, 0.01);
    box(this.scene, [0.11, 1.75, 0.08], [-5.91, 1.9, 3.56], windowFrame, 0.01);
    box(this.scene, [0.11, 0.08, 2.9], [-5.91, 2.72, 2.15], windowFrame, 0.01);
    box(this.scene, [0.11, 0.08, 2.9], [-5.91, 1.08, 2.15], windowFrame, 0.01);
    box(this.scene, [0.1, 1.65, 0.035], [-5.9, 1.9, 2.15], windowFrame, 0);

    const floorMark = addMesh(this.scene, new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: makeFloorMarkTexture(), transparent: true, depthWrite: false }), [0, 0.048, 1.3], [-Math.PI / 2, 0, 0]);
    floorMark.castShadow = false;
  }

  accentMaterial(zoneId, color = ICE, intensity = 0.58) {
    const material = surface(0x2a405e, 0.42, 0.16, { emissive: color, emissiveIntensity: intensity });
    material.userData.baseIntensity = intensity;
    const zone = this.zones.get(zoneId);
    if (zone) zone.materials.push(material);
    return material;
  }

  registerZone(id, group, anchor, approach, hitCenter, hitSize) {
    this.scene.add(group);
    const zone = { group, anchor: new THREE.Vector3(...anchor), approach, materials: [], ring: null };
    this.zones.set(id, zone);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.25, 0.29, 32),
      new THREE.MeshBasicMaterial({ color: ICE, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(approach[0], 0.052, approach[1]);
    this.scene.add(ring);
    zone.ring = ring;

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(...hitSize),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
    );
    hitbox.position.set(...hitCenter);
    hitbox.userData.zoneId = id;
    this.scene.add(hitbox);
    this.hitboxes.push(hitbox);
  }

  createZones() {
    this.buildArchive();
    this.buildExperience();
    this.buildLeadership();
    this.buildSkills();
    this.buildAbout();
    this.buildContacts();

    this.obstacles = [
      { minX: -2.05, maxX: 4.75, minZ: -4.95, maxZ: -3.78 },
      { minX: -5.78, maxX: -2.85, minZ: -4.95, maxZ: -4.0 },
      { minX: -5.45, maxX: -2.25, minZ: -1.4, maxZ: 0.78 },
      { minX: 2.48, maxX: 5.5, minZ: -1.25, maxZ: 0.48 },
      { minX: -4.55, maxX: -3.05, minZ: 2.48, maxZ: 3.8 },
      { minX: 2.62, maxX: 5.08, minZ: 2.42, maxZ: 3.85 },
      { minX: -5.65, maxX: -4.75, minZ: 3.15, maxZ: 4.15 },
    ];
  }

  buildArchive() {
    const id = 'cases';
    const group = new THREE.Group();
    group.position.set(1.35, 0, -4.45);
    this.registerZone(id, group, [1.35, 2.8, -4.05], [1.25, -3.18], [1.35, 1.35, -4.35], [6.9, 2.8, 1.45]);
    const zone = this.zones.get(id);

    const cabinet = surface(0x161c26, 0.62, 0.18);
    const inner = surface(0x090e16, 0.9, 0.02);
    const shelf = surface(0x263141, 0.5, 0.3);
    box(group, [6.55, 0.72, 0.76], [0, 0.39, 0], cabinet, 0.055);
    box(group, [6.55, 1.7, 0.16], [0, 1.68, -0.29], inner, 0.025);
    box(group, [6.66, 0.09, 0.72], [0, 0.83, 0], shelf, 0.02);
    box(group, [6.66, 0.09, 0.72], [0, 2.52, 0], shelf, 0.02);
    box(group, [6.25, 0.035, 0.055], [0, 2.57, 0.22], this.accentMaterial(id), 0.01);

    const companies = [
      { name: 'Т1', count: 6, color: 0x6688b5 },
      { name: 'РСХБ', count: 2, color: 0x8291a3 },
      { name: 'X5', count: 1, color: 0x789f9b },
      { name: 'ИнфоТеКС', count: 4, color: 0x7b86a6 },
    ];
    companies.forEach((company, column) => {
      const centerX = -2.43 + column * 1.62;
      box(group, [0.055, 1.66, 0.68], [centerX - 0.8, 1.68, 0], shelf, 0.012);
      const label = addMesh(group, new THREE.PlaneGeometry(1.34, 0.34), new THREE.MeshBasicMaterial({ map: makeLabelTexture(company.name, `${company.count} ${company.count === 1 ? 'CASE' : 'CASES'}`), transparent: true }), [centerX, 2.27, 0.225]);
      label.castShadow = false;
      for (let index = 0; index < company.count; index += 1) {
        const usableWidth = 1.25;
        const x = centerX - usableWidth / 2 + (index + 0.5) * (usableWidth / company.count);
        const width = Math.min(0.16, usableWidth / company.count - 0.045);
        const height = 0.84 + ((index + column) % 3) * 0.055;
        const cartridgeMaterial = surface(company.color, 0.6, 0.12);
        box(group, [width, height, 0.38], [x, 1.02 + height / 2, 0.09], cartridgeMaterial, 0.018);
        box(group, [Math.max(0.035, width * 0.45), 0.025, 0.015], [x, 1.17, 0.288], this.accentMaterial(id, ICE, 0.4), 0.004);
      }
    });
    box(group, [0.055, 1.66, 0.68], [4.05 - 0.8, 1.68, 0], shelf, 0.012);

    for (let i = 0; i < 4; i += 1) {
      box(group, [1.35, 0.04, 0.035], [-2.42 + i * 1.62, 0.43, 0.395], shelf, 0.006);
      cylinder(group, 0.024, 0.024, 0.03, [-2.42 + i * 1.62, 0.56, 0.405], this.accentMaterial(id, ICE, 0.35), 10).rotation.x = Math.PI / 2;
    }
    zone.group.traverse((item) => { if (item.isMesh) item.receiveShadow = true; });
  }

  buildExperience() {
    const id = 'experience';
    const group = new THREE.Group();
    group.position.set(-4.35, 0, -4.67);
    this.registerZone(id, group, [-4.35, 2.65, -4.25], [-4.2, -3.34], [-4.35, 1.4, -4.55], [3.05, 2.8, 1.2]);
    const panel = surface(0x0d141e, 0.8, 0.08);
    const metal = surface(0x293444, 0.48, 0.32);
    box(group, [2.75, 1.7, 0.14], [0, 1.66, 0], panel, 0.04);
    box(group, [2.86, 0.62, 0.66], [0, 0.34, 0.1], metal, 0.04);
    box(group, [2.25, 0.028, 0.04], [0, 1.82, 0.1], this.accentMaterial(id), 0.008);
    const heights = [0.43, 0.25, 0.17, 0.68];
    const years = ['2017', '2020', '2021', '2026'];
    [-0.87, -0.29, 0.29, 0.87].forEach((x, index) => {
      const node = addMesh(group, new THREE.SphereGeometry(0.055, 12, 8), this.accentMaterial(id, ICE, 0.65), [x, 1.82, 0.14]);
      node.castShadow = false;
      box(group, [0.13, heights[index], 0.06], [x, 1.62 - heights[index] / 2, 0.105], surface(0x324762 + index * 0x030303, 0.65, 0.1), 0.015);
      const label = addMesh(group, new THREE.PlaneGeometry(0.52, 0.16), new THREE.MeshBasicMaterial({ map: makeLabelTexture(years[index]), transparent: true }), [x, 0.93, 0.09]);
      label.castShadow = false;
    });
    for (let i = 0; i < 4; i += 1) {
      const book = box(group, [0.38, 0.045, 0.48], [-0.83 + i * 0.13, 0.68 + i * 0.048, 0.12], surface(i % 2 ? 0x29374a : 0x5a6674, 0.85), 0.008);
      book.rotation.y = -0.12 + i * 0.05;
    }
    box(group, [0.72, 0.055, 0.5], [0.75, 0.69, 0.12], surface(0xd4d7d4, 0.92), 0.01);
    box(group, [0.4, 0.012, 0.025], [0.75, 0.724, 0.13], this.accentMaterial(id, ICE, 0.35), 0.003);
  }

  buildLeadership() {
    const id = 'leadership';
    const group = new THREE.Group();
    group.position.set(-3.85, 0, -0.25);
    this.registerZone(id, group, [-3.85, 1.8, -0.25], [-1.72, 1.05], [-3.85, 0.85, -0.25], [3.65, 1.9, 3.05]);
    const table = surface(0x1c2633, 0.5, 0.26);
    const leg = surface(0x111822, 0.48, 0.42);
    const chair = surface(0x232d3b, 0.8, 0.08);
    box(group, [2.5, 0.14, 1.46], [0, 0.78, 0], table, 0.09);
    box(group, [2.25, 0.025, 0.035], [0, 0.81, 0.735], this.accentMaterial(id, ICE, 0.48), 0.006);
    for (const x of [-0.88, 0.88]) for (const z of [-0.43, 0.43]) cylinder(group, 0.055, 0.075, 0.72, [x, 0.37, z], leg, 10);

    const stools = [[-1.47, -0.43], [-1.47, 0.43], [1.47, -0.43], [1.47, 0.43], [-0.65, -1.02], [0.65, -1.02], [0, 1.04]];
    stools.forEach(([x, z], index) => {
      cylinder(group, 0.22, 0.22, 0.1, [x, 0.47, z], chair, 16);
      cylinder(group, 0.04, 0.055, 0.43, [x, 0.22, z], leg, 10);
      const token = cylinder(group, 0.055, 0.055, 0.025, [x * 0.57, 0.885, z * 0.45], index === 6 ? this.accentMaterial(id) : surface(0x6c7d91, 0.65), 12);
      token.castShadow = false;
    });

    const cardColors = [0x5b718c, 0x344c69, 0x8191a4];
    [[-0.66, -0.15, -0.12], [0, 0.2, 0.08], [0.66, -0.12, 0.12]].forEach(([x, z, rotation], index) => {
      const card = box(group, [0.54, 0.025, 0.4], [x, 0.88 + index * 0.005, z], surface(cardColors[index], 0.75), 0.018);
      card.rotation.y = rotation;
      for (let line = 0; line < 3; line += 1) {
        const mark = box(group, [0.28 - line * 0.04, 0.008, 0.015], [x, 0.9 + index * 0.005, z - 0.1 + line * 0.07], surface(0xc0cfdf, 0.8), 0.002);
        mark.rotation.y = rotation;
      }
    });

    box(group, [1.05, 0.64, 0.06], [0, 1.22, -0.36], leg, 0.035, [-0.12, 0, 0]);
    const reviewScreen = addMesh(group, new THREE.PlaneGeometry(0.95, 0.53), new THREE.MeshBasicMaterial({ map: makeInterfaceTexture('review') }), [0, 1.23, -0.322], [-0.12, 0, 0]);
    reviewScreen.castShadow = false;
  }

  buildSkills() {
    const id = 'skills';
    const group = new THREE.Group();
    group.position.set(4, 0, -0.35);
    this.registerZone(id, group, [4, 1.95, -0.25], [1.95, 0.95], [4, 1.0, -0.35], [3.25, 2.2, 2.1]);
    const desk = surface(0x1a222d, 0.56, 0.22);
    const metal = surface(0x101720, 0.42, 0.48);
    box(group, [2.55, 0.14, 1.18], [0, 0.78, 0], desk, 0.065);
    box(group, [2.25, 0.025, 0.035], [0, 0.81, 0.6], this.accentMaterial(id), 0.006);
    for (const x of [-0.95, 0.95]) box(group, [0.11, 0.72, 0.8], [x, 0.38, 0], metal, 0.025);
    box(group, [0.1, 0.46, 0.1], [0, 1.0, -0.25], metal, 0.015);
    box(group, [1.3, 0.79, 0.085], [0, 1.42, -0.28], metal, 0.045);
    const monitor = addMesh(group, new THREE.PlaneGeometry(1.18, 0.66), new THREE.MeshBasicMaterial({ map: makeInterfaceTexture() }), [0, 1.42, -0.232]);
    monitor.castShadow = false;
    box(group, [0.86, 0.04, 0.28], [0.05, 0.885, 0.3], surface(0x283444, 0.64, 0.16), 0.025);
    for (let row = 0; row < 3; row += 1) for (let col = 0; col < 8; col += 1) {
      box(group, [0.06, 0.008, 0.038], [-0.22 + col * 0.08, 0.91, 0.22 + row * 0.065], surface(0x607289, 0.8), 0.005);
    }
    box(group, [0.13, 0.055, 0.2], [0.68, 0.9, 0.3], surface(0x35465b, 0.62), 0.05);

    const glass = surface(0x44638a, 0.25, 0.18, { transparent: true, opacity: 0.55 });
    for (let i = 0; i < 3; i += 1) {
      const layer = box(group, [0.38, 0.045, 0.44], [-0.93 + i * 0.045, 0.93 + i * 0.09, -0.04 - i * 0.025], i === 2 ? this.accentMaterial(id, ICE, 0.42) : glass, 0.018);
      layer.rotation.y = -0.15;
    }
    cylinder(group, 0.09, 0.075, 0.22, [0.98, 0.95, -0.08], surface(0x586674, 0.72), 16);
    cylinder(group, 0.066, 0.066, 0.008, [0.98, 1.065, -0.08], surface(0x16100e, 0.95), 16);
  }

  buildAbout() {
    const id = 'about';
    const group = new THREE.Group();
    group.position.set(-3.8, 0, 3.1);
    group.rotation.y = 0.18;
    this.registerZone(id, group, [-3.8, 2.15, 3.15], [-2.35, 2.55], [-3.8, 1.0, 3.1], [1.85, 2.2, 1.65]);
    const frame = surface(0x1d2836, 0.45, 0.35);
    const base = surface(0x111821, 0.58, 0.3);
    box(group, [0.9, 0.12, 0.68], [0, 0.07, 0], base, 0.055);
    box(group, [0.2, 1.05, 0.2], [0, 0.59, -0.06], frame, 0.035);
    box(group, [1.06, 1.3, 0.13], [0, 1.38, 0], frame, 0.065);
    box(group, [0.9, 1.12, 0.025], [0, 1.4, 0.071], surface(0x080d13, 0.9), 0.025);

    const portraitMaterial = new THREE.MeshBasicMaterial({ color: 0x182028 });
    const portrait = addMesh(group, new THREE.PlaneGeometry(0.78, 0.88), portraitMaterial, [0, 1.47, 0.087]);
    portrait.castShadow = false;
    new THREE.TextureLoader().load('./avatar-1.webp', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      portraitMaterial.map = texture;
      portraitMaterial.color.set(0xffffff);
      portraitMaterial.needsUpdate = true;
    }, undefined, () => {
      portraitMaterial.color.set(0x26364a);
    });
    box(group, [0.72, 0.025, 0.025], [0, 0.91, 0.086], this.accentMaterial(id), 0.006);
    box(group, [0.42, 0.055, 0.03], [0, 0.77, 0.075], base, 0.008);
  }

  buildContacts() {
    const id = 'contacts';
    const group = new THREE.Group();
    group.position.set(3.8, 0, 3.15);
    group.rotation.y = -0.12;
    this.registerZone(id, group, [3.8, 1.75, 3.1], [2.05, 2.5], [3.8, 0.8, 3.15], [2.75, 1.8, 1.85]);
    const consoleMaterial = surface(0x18222f, 0.52, 0.28);
    const dark = surface(0x0b1119, 0.65, 0.18);
    box(group, [2.08, 0.68, 1.02], [0, 0.36, 0], consoleMaterial, 0.075);
    const top = box(group, [2.1, 0.14, 1.04], [0, 0.75, -0.02], dark, 0.055);
    top.rotation.x = -0.1;
    box(group, [1.82, 0.025, 0.035], [0, 0.52, 0.52], this.accentMaterial(id), 0.006);

    ['TG', '@', '+7'].forEach((label, index) => {
      const x = -0.62 + index * 0.62;
      const key = box(group, [0.42, 0.13, 0.43], [x, 0.89, 0.06], index === 0 ? this.accentMaterial(id) : surface(0x334860, 0.42, 0.22, { emissive: ICE, emissiveIntensity: 0.22 }), 0.055);
      key.rotation.x = -0.1;
      const labelPlane = addMesh(group, new THREE.PlaneGeometry(0.3, 0.15), new THREE.MeshBasicMaterial({ map: makeLabelTexture(label), transparent: true }), [x, 0.963, 0.085], [-Math.PI / 2 - 0.1, 0, 0]);
      labelPlane.castShadow = false;
    });
    cylinder(group, 0.035, 0.035, 0.45, [0.87, 1.0, -0.28], consoleMaterial, 10);
    const beacon = addMesh(group, new THREE.SphereGeometry(0.075, 12, 8), this.accentMaterial(id, ICE, 1.0), [0.87, 1.25, -0.28]);
    beacon.castShadow = false;
    box(group, [0.48, 0.24, 0.04], [-0.65, 0.28, 0.525], dark, 0.025);
    box(group, [0.32, 0.018, 0.018], [-0.65, 0.3, 0.551], this.accentMaterial(id, ICE, 0.35), 0.004);
  }

  createDecor() {
    const plant = new THREE.Group();
    plant.position.set(-5.15, 0, 3.65);
    this.scene.add(plant);
    const pot = surface(0x29313a, 0.82, 0.05);
    const stem = surface(0x344a43, 0.95);
    const leaves = surface(0x3f5d56, 0.9);
    cylinder(plant, 0.28, 0.22, 0.48, [0, 0.25, 0], pot, 14);
    for (let i = 0; i < 7; i += 1) {
      const angle = i * 2.4;
      const height = 0.65 + (i % 3) * 0.2;
      const branch = cylinder(plant, 0.018, 0.025, height, [Math.sin(angle) * 0.08, 0.47 + height / 2, Math.cos(angle) * 0.08], stem, 7);
      branch.rotation.z = Math.sin(angle) * 0.24;
      const leaf = addMesh(plant, new THREE.SphereGeometry(0.2, 8, 6), leaves, [Math.sin(angle) * 0.24, 0.62 + height, Math.cos(angle) * 0.24]);
      leaf.scale.set(0.65, 1.65, 0.42);
      leaf.rotation.z = Math.sin(angle) * 0.5;
    }

    const lamp = new THREE.Group();
    lamp.position.set(5.25, 0, -2.5);
    this.scene.add(lamp);
    const lampMetal = surface(0x27313e, 0.42, 0.5);
    cylinder(lamp, 0.24, 0.28, 0.07, [0, 0.045, 0], lampMetal, 18);
    cylinder(lamp, 0.025, 0.035, 2.25, [0, 1.15, 0], lampMetal, 10);
    const shade = cylinder(lamp, 0.12, 0.36, 0.36, [0, 2.25, 0], surface(0x354254, 0.52, 0.25), 20);
    shade.rotation.z = Math.PI;
    const lampLight = new THREE.PointLight(0xdbe7ff, 5, 4.2, 2);
    lampLight.position.set(0, 2.02, 0);
    lamp.add(lampLight);
  }

  bindEvents() {
    const canvas = this.renderer.domElement;
    this.onPointerDown = (event) => {
      this.pointerStart = { x: event.clientX, y: event.clientY };
    };
    this.onPointerMove = (event) => {
      this.updatePointer(event);
      const hit = this.raycastZone();
      const nextHover = hit?.object.userData.zoneId || null;
      this.avatarHovered = Boolean(hit?.object.userData.isAvatar);
      if (nextHover !== this.hoveredZone) {
        this.hoveredZone = nextHover;
        this.callbacks.onHover?.(nextHover);
      }
      canvas.style.cursor = nextHover || this.avatarHovered ? 'pointer' : 'default';
    };
    this.onPointerUp = (event) => {
      if (!this.pointerStart) return;
      const distance = Math.hypot(event.clientX - this.pointerStart.x, event.clientY - this.pointerStart.y);
      this.pointerStart = null;
      if (distance > 7) return;
      this.updatePointer(event);
      const zoneHit = this.raycastZone();
      if (zoneHit?.object.userData.isAvatar) {
        this.playAvatarAction('wave');
        return;
      }
      if (zoneHit) {
        this.callbacks.onZone?.(zoneHit.object.userData.zoneId);
        return;
      }
      const floorHit = this.raycaster.intersectObject(this.floor, false)[0];
      if (floorHit) this.moveTo(floorHit.point.x, floorHit.point.z);
    };
    this.onPointerLeave = () => {
      this.hoveredZone = null;
      this.callbacks.onHover?.(null);
      canvas.style.cursor = 'default';
    };
    this.onKeyDown = (event) => {
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
      const raw = event.key.toLowerCase();
      if (raw.startsWith('arrow') && event.target instanceof HTMLElement && event.target.closest('#zone-panel')) return;
      const key = MOVE_KEYS[raw];
      if (key) {
        event.preventDefault();
        this.keys.add(key);
        this.path = [];
        this.walking = false;
        this.faceTarget = null;
        this.avatar?.stopAction?.();
        return;
      }
      if (raw === 'e' || raw === 'у') {
        const nearest = this.getNearestZone();
        if (nearest && nearest.distance < 2.15) this.callbacks.onZone?.(nearest.id);
      }
    };
    this.onKeyUp = (event) => {
      const key = MOVE_KEYS[event.key.toLowerCase()];
      if (key) this.keys.delete(key);
    };
    this.onBlur = () => this.keys.clear();
    this.onVisibility = () => { this.lastTime = 0; };
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  updatePointer(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
  }

  raycastZone() {
    return this.raycaster.intersectObjects(this.hitboxes, false)[0] || null;
  }

  setHoveredZone(id) {
    this.hoveredZone = id;
    this.callbacks.onHover?.(id);
  }

  setActiveZone(id) {
    this.activeZone = id;
  }

  goToZone(id) {
    const zone = this.zones.get(id);
    if (!zone) return;
    this.faceTarget = zone.group.position.clone();
    this.moveTo(zone.approach[0], zone.approach[1], zone.anchor);
  }

  moveTo(x, z, faceTarget = null) {
    if (!this.avatar) return;
    const start = new THREE.Vector2(this.avatar.root.position.x, this.avatar.root.position.z);
    const requestedTarget = new THREE.Vector2(x, z);
    const path = this.findPath(start, requestedTarget);
    if (!path.length) return;
    this.avatar.stopAction?.();
    const target = path[path.length - 1];
    this.faceTarget = faceTarget ? new THREE.Vector3(faceTarget.x, 0, faceTarget.z) : null;
    this.destination.position.set(target.x, 0.055, target.y);
    this.destination.material.opacity = this.reducedMotion ? 0 : 0.65;
    this.path = path;
    this.pathIndex = start.distanceTo(path[0]) < 0.08 && path.length > 1 ? 1 : 0;
    this.walking = true;
    this.callbacks.onMove?.(true);
  }

  findPath(start, target) {
    if (!this.pointBlocked(target.x, target.y) && this.lineWalkable(start, target)) return [target];
    const cell = 0.42;
    const minX = ROOM_BOUNDS.minX;
    const minZ = ROOM_BOUNDS.minZ;
    const columns = Math.floor((ROOM_BOUNDS.maxX - minX) / cell) + 1;
    const rows = Math.floor((ROOM_BOUNDS.maxZ - minZ) / cell) + 1;
    const count = columns * rows;
    const toWorld = (ix, iz) => new THREE.Vector2(minX + ix * cell, minZ + iz * cell);
    const toIndex = (ix, iz) => iz * columns + ix;
    const nearestCell = (point) => {
      const baseX = Math.max(0, Math.min(columns - 1, Math.round((point.x - minX) / cell)));
      const baseZ = Math.max(0, Math.min(rows - 1, Math.round((point.y - minZ) / cell)));
      for (let radius = 0; radius < 9; radius += 1) {
        let best = null;
        let bestDistance = Infinity;
        for (let dz = -radius; dz <= radius; dz += 1) {
          for (let dx = -radius; dx <= radius; dx += 1) {
            if (radius && Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
            const ix = baseX + dx;
            const iz = baseZ + dz;
            if (ix < 0 || iz < 0 || ix >= columns || iz >= rows) continue;
            const world = toWorld(ix, iz);
            if (this.pointBlocked(world.x, world.y)) continue;
            const distance = world.distanceToSquared(point);
            if (distance < bestDistance) {
              best = [ix, iz];
              bestDistance = distance;
            }
          }
        }
        if (best) return best;
      }
      return null;
    };

    const startCell = nearestCell(start);
    const goalCell = nearestCell(target);
    if (!startCell || !goalCell) return [];
    const startIndex = toIndex(...startCell);
    const goalIndex = toIndex(...goalCell);
    const gScore = new Float32Array(count);
    gScore.fill(Infinity);
    const cameFrom = new Int32Array(count);
    cameFrom.fill(-1);
    const closed = new Uint8Array(count);
    const open = [startIndex];
    gScore[startIndex] = 0;
    const heuristic = (index) => {
      const x = index % columns;
      const z = Math.floor(index / columns);
      const dx = Math.abs(x - goalCell[0]);
      const dz = Math.abs(z - goalCell[1]);
      return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz);
    };
    const directions = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
    let found = false;
    let guard = 0;
    while (open.length && guard < count * 3) {
      guard += 1;
      let bestOpen = 0;
      let bestScore = Infinity;
      for (let i = 0; i < open.length; i += 1) {
        const score = gScore[open[i]] + heuristic(open[i]);
        if (score < bestScore) { bestScore = score; bestOpen = i; }
      }
      const current = open.splice(bestOpen, 1)[0];
      if (current === goalIndex) { found = true; break; }
      if (closed[current]) continue;
      closed[current] = 1;
      const cx = current % columns;
      const cz = Math.floor(current / columns);
      for (const [dx, dz, cost] of directions) {
        const nx = cx + dx;
        const nz = cz + dz;
        if (nx < 0 || nz < 0 || nx >= columns || nz >= rows) continue;
        const next = toIndex(nx, nz);
        if (closed[next]) continue;
        const world = toWorld(nx, nz);
        if (this.pointBlocked(world.x, world.y)) continue;
        if (dx && dz) {
          const sideA = toWorld(cx + dx, cz);
          const sideB = toWorld(cx, cz + dz);
          if (this.pointBlocked(sideA.x, sideA.y) || this.pointBlocked(sideB.x, sideB.y)) continue;
        }
        const tentative = gScore[current] + cost;
        if (tentative >= gScore[next]) continue;
        cameFrom[next] = current;
        gScore[next] = tentative;
        if (!open.includes(next)) open.push(next);
      }
    }
    if (!found) return [];
    const cells = [];
    let current = goalIndex;
    while (current !== -1) {
      cells.push(toWorld(current % columns, Math.floor(current / columns)));
      if (current === startIndex) break;
      current = cameFrom[current];
    }
    cells.reverse();
    const finalTarget = this.pointBlocked(target.x, target.y) ? cells[cells.length - 1] : target;
    const raw = [start, ...cells.slice(1), finalTarget];
    const smoothed = [];
    let anchor = 0;
    while (anchor < raw.length - 1) {
      let next = raw.length - 1;
      while (next > anchor + 1 && !this.lineWalkable(raw[anchor], raw[next])) next -= 1;
      smoothed.push(raw[next]);
      anchor = next;
    }
    return smoothed;
  }

  pointBlocked(x, z, radius = 0.22) {
    if (x < ROOM_BOUNDS.minX + radius || x > ROOM_BOUNDS.maxX - radius || z < ROOM_BOUNDS.minZ + radius || z > ROOM_BOUNDS.maxZ - radius) return true;
    return this.obstacles.some((obstacle) => x > obstacle.minX - radius && x < obstacle.maxX + radius && z > obstacle.minZ - radius && z < obstacle.maxZ + radius);
  }

  lineWalkable(start, end) {
    const distance = start.distanceTo(end);
    const steps = Math.max(1, Math.ceil(distance / 0.13));
    for (let i = 1; i <= steps; i += 1) {
      const t = i / steps;
      if (this.pointBlocked(start.x + (end.x - start.x) * t, start.y + (end.y - start.y) * t)) return false;
    }
    return true;
  }

  getNearestZone() {
    if (!this.avatar) return null;
    let nearest = null;
    for (const [id, zone] of this.zones) {
      const distance = Math.hypot(this.avatar.root.position.x - zone.approach[0], this.avatar.root.position.z - zone.approach[1]);
      if (!nearest || distance < nearest.distance) nearest = { id, distance };
    }
    return nearest;
  }

  snapFaceTarget() {
    if (!this.faceTarget || !this.avatar) return;
    const dx = this.faceTarget.x - this.avatar.root.position.x;
    const dz = this.faceTarget.z - this.avatar.root.position.z;
    if (Math.hypot(dx, dz) > 0.05) this.avatar.root.rotation.y = Math.atan2(dx, dz);
  }

  playAvatarAction(name) {
    if (!this.avatar) return false;
    this.path = [];
    this.pathIndex = 0;
    this.walking = false;
    this.callbacks.onMove?.(false);
    const played = this.avatar.playAction(name);
    if (played) this.callbacks.onAvatarAction?.(name);
    return played;
  }

  triggerAvatarBlink() {
    return this.avatar?.triggerBlink() || false;
  }

  getAvatarDebugState() {
    if (!this.avatar) return null;
    return {
      ...this.avatar.getState(),
      position: {
        x: this.avatar.root.position.x,
        y: this.avatar.root.position.y,
        z: this.avatar.root.position.z,
      },
      rotationY: this.avatar.root.rotation.y,
      activeZone: this.activeZone,
    };
  }

  setAvatarDebugView({ azimuth = 0, headOnly = false } = {}) {
    if (!this.avatar || !this.camera) return;
    const target = new THREE.Vector3(
      this.avatar.root.position.x,
      headOnly ? 1.68 : 1.0,
      this.avatar.root.position.z,
    );
    const distance = headOnly ? 3.2 : 5.2;
    this.camera.position.set(
      target.x + Math.sin(azimuth) * distance,
      target.y + (headOnly ? 0.25 : 2.2),
      target.z + Math.cos(azimuth) * distance,
    );
    this.camera.lookAt(target);
    this.camera.zoom = headOnly ? 7.4 : 3.0;
    this.camera.updateProjectionMatrix();
  }

  zoom(direction) {
    if (!this.camera) return;
    const next = this.camera.zoom * (direction > 0 ? 1.16 : 1 / 1.16);
    this.camera.zoom = Math.max(0.78, Math.min(1.55, next));
    this.camera.updateProjectionMatrix();
  }

  resetView() {
    if (!this.camera) return;
    this.camera.zoom = this.defaultZoom;
    this.camera.position.set(11.5, 13.2, 16.5);
    this.camera.lookAt(0, 0.75, 0);
    this.camera.updateProjectionMatrix();
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const host = this.container.parentElement;
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    const aspect = width / height;
    const viewHeight = Math.max(12.4, 16.9 / aspect);
    this.camera.left = -viewHeight * aspect / 2;
    this.camera.right = viewHeight * aspect / 2;
    this.camera.top = viewHeight / 2;
    this.camera.bottom = -viewHeight / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  updateHotspots() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    for (const [id, element] of this.hotspotElements) {
      const zone = this.zones.get(id);
      if (!zone) continue;
      this.tempVector.copy(zone.anchor).project(this.camera);
      const x = (this.tempVector.x * 0.5 + 0.5) * width;
      const y = (-this.tempVector.y * 0.5 + 0.5) * height;
      const visible = this.tempVector.z > -1 && this.tempVector.z < 1 && x > 25 && x < width - 25 && y > 20 && y < height - 30;
      element.style.left = `${x.toFixed(1)}px`;
      element.style.top = `${y.toFixed(1)}px`;
      element.style.visibility = visible ? 'visible' : 'hidden';
    }
  }

  updateMovement(delta) {
    if (!this.avatar) return;
    const position = this.avatar.root.position;
    let moving = false;
    let desiredRotation = null;
    const keyDirection = new THREE.Vector2(
      (this.keys.has('d') || this.keys.has('в') ? 1 : 0) - (this.keys.has('a') || this.keys.has('ф') ? 1 : 0),
      (this.keys.has('s') || this.keys.has('ы') ? 1 : 0) - (this.keys.has('w') || this.keys.has('ц') ? 1 : 0),
    );
    if (keyDirection.lengthSq() > 0) {
      keyDirection.normalize().multiplyScalar(1.8 * delta);
      const nextX = position.x + keyDirection.x;
      const nextZ = position.z + keyDirection.y;
      if (!this.pointBlocked(nextX, position.z)) position.x = nextX;
      if (!this.pointBlocked(position.x, nextZ)) position.z = nextZ;
      desiredRotation = Math.atan2(keyDirection.x, keyDirection.y);
      moving = true;
      this.destination.material.opacity = 0;
    } else if (this.walking && this.pathIndex < this.path.length) {
      const target = this.path[this.pathIndex];
      const dx = target.x - position.x;
      const dz = target.y - position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.035) {
        position.x = target.x;
        position.z = target.y;
        this.pathIndex += 1;
        if (this.pathIndex >= this.path.length) {
          this.walking = false;
          this.path = [];
          this.callbacks.onMove?.(false);
          const action = ZONE_ACTIONS[this.activeZone];
          if (action) this.playAvatarAction(action);
        }
      } else {
        const step = Math.min(distance, 1.85 * delta);
        position.x += dx / distance * step;
        position.z += dz / distance * step;
        desiredRotation = Math.atan2(dx, dz);
        moving = true;
      }
    }

    if (!moving && !this.walking && this.faceTarget) {
      const dx = this.faceTarget.x - position.x;
      const dz = this.faceTarget.z - position.z;
      if (Math.hypot(dx, dz) > 0.05) desiredRotation = Math.atan2(dx, dz);
    }
    if (desiredRotation !== null) {
      const difference = Math.atan2(Math.sin(desiredRotation - this.avatar.root.rotation.y), Math.cos(desiredRotation - this.avatar.root.rotation.y));
      this.avatar.root.rotation.y += difference * Math.min(1, delta * 10);
    }
    this.destination.material.opacity *= Math.max(0, 1 - delta * (this.walking ? 0.15 : 2.4));
    return moving;
  }

  updateZoneVisuals() {
    for (const [id, zone] of this.zones) {
      const active = this.activeZone === id;
      const hovered = this.hoveredZone === id;
      for (const material of zone.materials) {
        const base = material.userData.baseIntensity ?? 0.5;
        const target = base + (active ? 0.85 : hovered ? 0.5 : 0);
        material.emissiveIntensity += (target - material.emissiveIntensity) * 0.12;
      }
      const targetOpacity = active ? 0.58 : hovered ? 0.34 : 0.11;
      zone.ring.material.opacity += (targetOpacity - zone.ring.material.opacity) * 0.12;
      const pulse = active && !this.reducedMotion ? 1 + Math.sin(this.elapsed * 2.4) * 0.07 : 1;
      zone.ring.scale.setScalar(pulse);
    }
  }

  trackPerformance(rawDelta) {
    this.performanceTime += rawDelta;
    this.performanceFrames += 1;
    if (this.performanceTime < 2.5) return;
    const average = this.performanceTime / Math.max(1, this.performanceFrames);
    if (average > 1 / 24 && this.qualityScale > 0.65) {
      this.qualityScale = Math.max(0.65, this.qualityScale - 0.15);
      this.renderer.setPixelRatio(Math.max(0.65, this.basePixelRatio * this.qualityScale));
      this.resize();
    }
    this.performanceTime = 0;
    this.performanceFrames = 0;
  }

  animate(time) {
    if (this.disposed || document.hidden) return;
    const frameInterval = 1000 / (this.activeZone ? 24 : 30);
    if (this.lastRenderTime && time - this.lastRenderTime < frameInterval) return;
    this.lastRenderTime = time;
    const rawDelta = this.lastTime ? (time - this.lastTime) / 1000 : 0.016;
    const delta = Math.min(rawDelta, 0.34);
    this.lastTime = time;
    this.trackPerformance(rawDelta);
    this.elapsed += delta;
    const moving = this.updateMovement(delta);
    this.avatar.update(delta, this.elapsed, moving, this.reducedMotion);
    this.updateZoneVisuals();
    this.updateHotspots();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.renderer?.setAnimationLoop(null);
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.scene?.traverse((item) => {
      if (item.geometry) item.geometry.dispose();
      if (item.material) {
        const materials = Array.isArray(item.material) ? item.material : [item.material];
        materials.forEach((material) => {
          material.map?.dispose();
          material.dispose();
        });
      }
    });
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}
