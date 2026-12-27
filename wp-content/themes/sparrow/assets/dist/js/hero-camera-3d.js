import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * Converts a grayscale height canvas into a seamless tangent-space Normal Map
 * using a 3x3 Sobel filter.
 */
function heightCanvasToNormalTexture(heightCanvas, strength = 2.0, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext("2d");
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = w;
  normalCanvas.height = h;
  const dstCtx = normalCanvas.getContext("2d");
  const dstImg = dstCtx.createImageData(w, h);
  const dst = dstImg.data;

  const sample = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz);
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      dst[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  dstCtx.putImageData(dstImg, 0, 0);

  const tex = new THREE.CanvasTexture(normalCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Generates a linear roughness map from a height canvas.
 */
function heightCanvasToRoughnessTexture(heightCanvas, minR, maxR, invert = false, repeatX = 1, repeatY = 1) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;

  const rCanvas = document.createElement("canvas");
  rCanvas.width = w;
  rCanvas.height = h;
  const dstCtx = rCanvas.getContext("2d");
  const dstImg = dstCtx.createImageData(w, h);
  const dst = dstImg.data;

  for (let i = 0; i < src.length; i += 4) {
    let t = src[i] / 255;
    if (invert) t = 1 - t;
    const v = Math.round((minR + (maxR - minR) * t) * 255);
    dst[i] = v;
    dst[i + 1] = v;
    dst[i + 2] = v;
    dst[i + 3] = 255;
  }
  dstCtx.putImageData(dstImg, 0, 0);

  const tex = new THREE.CanvasTexture(rCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Generates seamless pebbled rubber grip maps (normal + roughness).
 */
function createPebbledGripMaps() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#363636";
  ctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 3 + rand() * 5.2;
    const ry = 2.5 + rand() * 4.2;
    const rot = rand() * Math.PI;
    const shade = Math.floor(155 + rand() * 85);

    for (let ox = -size; ox <= size; ox += size) {
      for (let oy = -size; oy <= size; oy += size) {
        if (x + ox < -16 || x + ox > size + 16 || y + oy < -16 || y + oy > size + 16) {
          continue;
        }
        ctx.save();
        ctx.translate(x + ox, y + oy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fill();
        ctx.strokeStyle = "#1c1c1c";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  return {
    normalMap: heightCanvasToNormalTexture(canvas, 2.2, 3.2, 3.2),
    roughnessMap: heightCanvasToRoughnessTexture(canvas, 0.58, 0.88, true, 3.2, 3.2),
  };
}

/**
 * Generates seamless fine-grain matte graphite polymer maps (normal + roughness).
 */
function createPolymerBodyMaps() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  let seed = 4242;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < data.length; i += 4) {
    const n = 112 + Math.floor(rand() * 34);
    data[i] = n;
    data[i + 1] = n;
    data[i + 2] = n;
    data[i + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);

  return {
    normalMap: heightCanvasToNormalTexture(canvas, 0.9, 6, 6),
    roughnessMap: heightCanvasToRoughnessTexture(canvas, 0.44, 0.62, false, 6, 6),
  };
}

/**
 * Generates seamless brushed-metal maps (color variation, normal, roughness).
 */
function createBrushedMetalMaps(baseHex = 0x8b919c, streakContrast = 18) {
  const size = 256;
  const heightCanvas = document.createElement("canvas");
  heightCanvas.width = size;
  heightCanvas.height = size;
  const hCtx = heightCanvas.getContext("2d");

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const baseColor = new THREE.Color(baseHex);
  const br = Math.round(baseColor.r * 255);
  const bg = Math.round(baseColor.g * 255);
  const bb = Math.round(baseColor.b * 255);

  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y++) {
    const delta = (rand() - 0.5) * 2 * streakContrast;
    const hv = Math.max(0, Math.min(255, Math.round(128 + delta * 2.5)));
    hCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
    hCtx.fillRect(0, y, size, 1);

    const cr = Math.max(0, Math.min(255, Math.round(br + delta)));
    const cg = Math.max(0, Math.min(255, Math.round(bg + delta)));
    const cb = Math.max(0, Math.min(255, Math.round(bb + delta)));
    cCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
    cCtx.fillRect(0, y, size, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);

  return {
    map,
    normalMap: heightCanvasToNormalTexture(heightCanvas, 0.75, 2, 2),
    roughnessMap: heightCanvasToRoughnessTexture(heightCanvas, 0.22, 0.42, true, 2, 2),
  };
}

/**
 * Generates crisp vertical knurled ridges (normal + roughness) for lens rings & dials.
 */
function createKnurlMaps(ridges = 136) {
  const w = 512;
  const h = 64;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  for (let x = 0; x < w; x++) {
    const wave = Math.sin((x / w) * Math.PI * 2 * ridges);
    const v = Math.floor(128 + wave * 124);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, 0, 1, h);
  }

  return {
    normalMap: heightCanvasToNormalTexture(canvas, 2.8, 1, 1),
    roughnessMap: heightCanvasToRoughnessTexture(canvas, 0.42, 0.82, true, 1, 1),
  };
}

/**
 * Generates top Mode Dial markings (M, A, S, P, AUTO, U1, U2, U3).
 */
function createModeDialTexture() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#121316";
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = "#32363e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  const labels = ["M", "A", "S", "P", "AUTO", "U1", "U2", "U3"];
  ctx.font = "700 20px Poppins, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  labels.forEach((lbl, i) => {
    const a = (i / labels.length) * Math.PI * 2 - Math.PI / 2;
    const x = 128 + Math.cos(a) * 82;
    const y = 128 + Math.sin(a) * 82;
    ctx.fillStyle = lbl === "M" ? "#e2e5ea" : "#cfd4dc";
    ctx.fillText(lbl, x, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates lens barrel distance/aperture markings.
 */
function createBarrelMarkingsTexture() {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#101216";
  ctx.fillRect(0, 0, w, h);

  ctx.font = "600 20px Poppins, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const stops = ["1.4", "2", "2.8", "4", "5.6", "8", "11", "16", "A"];
  stops.forEach((label, idx) => {
    const x = 140 + idx * 72;
    ctx.fillStyle = label === "A" ? "#c93b2b" : "#d4d8df";
    ctx.fillText(label, x, 54);
    ctx.fillStyle = "#7b818c";
    ctx.fillRect(x - 1, 82, 2, 16);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a rounded rectangle THREE.Shape centered at (0, 0).
 */
function roundedRectShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

/**
 * Constructs a realistic Nikon Z-inspired mirrorless camera matching the reference sheet.
 * Preserves all existing geometry, hierarchy, positions, rotations, scales, and animations.
 * Returns { root, setAperture(0..1), setGlow(0..1), dispose() }.
 */
function buildCameraRig() {
  const root = new THREE.Group();

  const polymerMaps = createPolymerBodyMaps();
  const gripMaps = createPebbledGripMaps();
  const knurlMaps = createKnurlMaps(136);
  const titaniumMaps = createBrushedMetalMaps(0x9ca2ad, 16);
  const anodizedMaps = createPolymerBodyMaps();
  const modeDialTex = createModeDialTexture();
  const markingsTex = createBarrelMarkingsTexture();

  const texturesToDispose = [
    polymerMaps.normalMap,
    polymerMaps.roughnessMap,
    gripMaps.normalMap,
    gripMaps.roughnessMap,
    knurlMaps.normalMap,
    knurlMaps.roughnessMap,
    titaniumMaps.map,
    titaniumMaps.normalMap,
    titaniumMaps.roughnessMap,
    anodizedMaps.normalMap,
    anodizedMaps.roughnessMap,
    modeDialTex,
    markingsTex,
  ];

  // Matte graphite polymer body
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x16181c,
    roughness: 1.0,
    roughnessMap: polymerMaps.roughnessMap,
    metalness: 0.22,
    normalMap: polymerMaps.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
  });

  // Brushed titanium-like metallic details (hot shoe, strap lugs, shutter button, mount ring)
  const metallicMat = new THREE.MeshStandardMaterial({
    map: titaniumMaps.map,
    roughness: 1.0,
    roughnessMap: titaniumMaps.roughnessMap,
    metalness: 0.9,
    normalMap: titaniumMaps.normalMap,
    normalScale: new THREE.Vector2(0.35, 0.35),
  });

  // Dark bead-blasted anodized aluminium (EVF housing, lens barrel collars, shutter collar)
  const darkAnodizedMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d23,
    roughness: 0.72,
    roughnessMap: anodizedMaps.roughnessMap,
    metalness: 0.68,
    normalMap: anodizedMaps.normalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
  });

  // Fine-pebbled black rubber grip & eyecup
  const gripMat = new THREE.MeshStandardMaterial({
    color: 0x141518,
    roughness: 1.0,
    roughnessMap: gripMaps.roughnessMap,
    metalness: 0.04,
    normalMap: gripMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
  });

  // Restrained deep red accent
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0x9e1f1f,
    roughness: 0.46,
    metalness: 0.08,
  });

  // Dark machined metal / rubberized knurl for rings & dials
  const knurlMat = new THREE.MeshStandardMaterial({
    color: 0x121418,
    roughness: 1.0,
    roughnessMap: knurlMaps.roughnessMap,
    metalness: 0.26,
    normalMap: knurlMaps.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
  });

  // Subtle professional lens markings
  const markingsMat = new THREE.MeshStandardMaterial({
    map: markingsTex,
    roughness: 0.42,
    metalness: 0.52,
    normalMap: anodizedMaps.normalMap,
    normalScale: new THREE.Vector2(0.2, 0.2),
  });

  const modeDialTopMat = new THREE.MeshStandardMaterial({
    map: modeDialTex,
    roughness: 0.38,
    metalness: 0.42,
  });

  const darkInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x030305,
    roughness: 0.94,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const lcdMat = new THREE.MeshPhysicalMaterial({
    color: 0x07080a,
    roughness: 0.07,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 0.9,
  });

  // Dark reflective optical glass with subtle green & purple multi-coating
  const outerGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0d211b,
    transparent: true,
    opacity: 0.26,
    metalness: 0.04,
    roughness: 0.02,
    ior: 1.54,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 0.92,
    specularIntensity: 0.85,
    specularColor: new THREE.Color(0x6ee7b7),
    iridescence: 0.85,
    iridescenceIOR: 1.33,
    iridescenceThicknessRange: [180, 420],
    depthWrite: false,
  });

  const innerGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1f1026,
    transparent: true,
    opacity: 0.22,
    metalness: 0.05,
    roughness: 0.03,
    ior: 1.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    specularColor: new THREE.Color(0xc084fc),
    iridescence: 0.65,
    iridescenceIOR: 1.42,
    depthWrite: false,
  });

  // Realistic dark metallic aperture blades
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0x0e1014,
    roughness: 0.44,
    metalness: 0.56,
    side: THREE.DoubleSide,
  });

  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffb347,
    transparent: true,
    opacity: 0.0,
  });

  // ------------------------------------------------------------------------
  // 1. Camera Body Chassis (Front/Back/Top/Bottom)
  // ------------------------------------------------------------------------
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const chassisGeo = new THREE.ExtrudeGeometry(roundedRectShape(2.96, 1.82, 0.12), {
    depth: 0.74,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.05,
    bevelThickness: 0.05,
  });
  chassisGeo.center();
  const chassis = new THREE.Mesh(chassisGeo, bodyMat);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  // Pebbled leatherette wrap panel on right-front (+X) & left side
  const sideWrapGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.62, 1.58, 0.06), {
    depth: 0.78,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.015,
    bevelThickness: 0.015,
  });
  sideWrapGeo.center();
  const rightWrap = new THREE.Mesh(sideWrapGeo, gripMat);
  rightWrap.position.set(1.16, -0.02, 0.0);
  bodyGroup.add(rightWrap);

  // Sculpted Ergonomic Right-Hand Grip (viewer's left: -X)
  const gripProfile = new THREE.Shape();
  gripProfile.moveTo(-0.38, -0.86);
  gripProfile.lineTo(0.28, -0.86);
  gripProfile.quadraticCurveTo(0.42, -0.1, 0.26, 0.72);
  gripProfile.lineTo(-0.28, 0.72);
  gripProfile.quadraticCurveTo(-0.46, -0.05, -0.38, -0.86);

  const gripGeo = new THREE.ExtrudeGeometry(gripProfile, {
    depth: 0.68,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.09,
    bevelThickness: 0.09,
  });
  gripGeo.center();
  const grip = new THREE.Mesh(gripGeo, gripMat);
  grip.position.set(-1.18, -0.06, 0.36);
  grip.rotation.y = 0.14;
  grip.castShadow = true;
  bodyGroup.add(grip);

  // Iconic Red Accent Wedge under the shutter deck
  const redWedgeShape = new THREE.Shape();
  redWedgeShape.moveTo(-0.24, 0);
  redWedgeShape.lineTo(0.28, 0.03);
  redWedgeShape.lineTo(0.22, -0.09);
  redWedgeShape.closePath();
  const redWedgeGeo = new THREE.ExtrudeGeometry(redWedgeShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.01,
    bevelThickness: 0.01,
  });
  redWedgeGeo.center();
  const redWedge = new THREE.Mesh(redWedgeGeo, redAccentMat);
  redWedge.position.set(-1.18, 0.44, 0.75);
  redWedge.rotation.y = 0.14;
  bodyGroup.add(redWedge);

  // Top shutter deck extension over grip
  const gripDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.36, 0.24, 32),
    darkAnodizedMat
  );
  gripDeck.position.set(-1.16, 0.74, 0.46);
  gripDeck.rotation.x = 0.22;
  gripDeck.castShadow = true;
  bodyGroup.add(gripDeck);

  // Shutter button + ON/OFF collar
  const shutterCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 0.08, 28),
    darkAnodizedMat
  );
  shutterCollar.position.set(-1.16, 0.87, 0.52);
  shutterCollar.rotation.x = 0.22;
  bodyGroup.add(shutterCollar);

  const shutterBtn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.09, 0.07, 28),
    metallicMat
  );
  shutterBtn.position.set(-1.16, 0.91, 0.53);
  shutterBtn.rotation.x = 0.22;
  bodyGroup.add(shutterBtn);

  // Front command wheel under red accent
  const frontDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.15, 0.08, 32),
    knurlMat
  );
  frontDial.position.set(-1.16, 0.54, 0.74);
  frontDial.rotation.x = Math.PI / 2;
  bodyGroup.add(frontDial);

  // Central EVF Prism Hump
  const evfShape = new THREE.Shape();
  evfShape.moveTo(-0.56, 0);
  evfShape.lineTo(0.56, 0);
  evfShape.lineTo(0.34, 0.48);
  evfShape.lineTo(-0.34, 0.48);
  evfShape.closePath();

  const evfGeo = new THREE.ExtrudeGeometry(evfShape, {
    depth: 0.84,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.035,
    bevelThickness: 0.035,
  });
  evfGeo.center();
  const evfHump = new THREE.Mesh(evfGeo, darkAnodizedMat);
  evfHump.position.set(0.0, 1.12, -0.04);
  evfHump.castShadow = true;
  bodyGroup.add(evfHump);

  // Rear Rubber Eyecup extending back (-Z)
  const eyecupGeo = new THREE.ExtrudeGeometry(roundedRectShape(0.66, 0.48, 0.08), {
    depth: 0.24,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.03,
    bevelThickness: 0.03,
  });
  eyecupGeo.center();
  const eyecup = new THREE.Mesh(eyecupGeo, gripMat);
  eyecup.position.set(0.0, 1.1, -0.54);
  bodyGroup.add(eyecup);

  // Brushed Metallic Hot Shoe on top of EVF
  const hotShoe = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.04, 0.44),
    metallicMat
  );
  hotShoe.position.set(0.0, 1.38, -0.04);
  bodyGroup.add(hotShoe);

  // Top Mode Dial & Left Secondary Dial
  const modeDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.16, 40),
    [knurlMat, modeDialTopMat, darkAnodizedMat]
  );
  modeDial.position.set(-0.76, 1.0, -0.1);
  modeDial.castShadow = true;
  bodyGroup.add(modeDial);

  const leftDial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.2, 0.13, 36),
    [knurlMat, modeDialTopMat, darkAnodizedMat]
  );
  leftDial.position.set(0.92, 0.99, -0.04);
  leftDial.castShadow = true;
  bodyGroup.add(leftDial);

  // Metallic Strap Lugs on both sides
  [-1.52, 1.52].forEach((xPos) => {
    const lugPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.1, 16),
      metallicMat
    );
    lugPost.rotation.z = Math.PI / 2;
    lugPost.position.set(xPos, 0.62, 0.0);
    bodyGroup.add(lugPost);

    const lugRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.018, 10, 20),
      metallicMat
    );
    lugRing.rotation.y = Math.PI / 2;
    lugRing.position.set(xPos + (xPos < 0 ? -0.04 : 0.04), 0.56, 0.0);
    bodyGroup.add(lugRing);
  });

  // Rear LCD Screen & Rear Control Wheel
  const lcdScreen = new THREE.Mesh(
    new THREE.BoxGeometry(1.76, 1.18, 0.06),
    lcdMat
  );
  lcdScreen.position.set(0.26, -0.08, -0.42);
  bodyGroup.add(lcdScreen);

  const rearDpad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.05, 32),
    knurlMat
  );
  rearDpad.rotation.x = Math.PI / 2;
  rearDpad.position.set(-0.98, -0.22, -0.42);
  bodyGroup.add(rearDpad);

  // ------------------------------------------------------------------------
  // 2. Wide-Diameter Prime Lens Assembly (+Z facing viewer)
  // ------------------------------------------------------------------------
  const lensGroup = new THREE.Group();
  lensGroup.position.set(0.14, -0.06, 0.42);
  root.add(lensGroup);

  // Chrome Lens Mount Ring
  const mountRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 0.92, 0.09, 56),
    metallicMat
  );
  mountRing.rotation.x = Math.PI / 2;
  mountRing.position.z = 0.05;
  lensGroup.add(mountRing);

  // Rear Barrel with Aperture Markings
  const rearBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.9, 0.3, 56),
    markingsMat
  );
  rearBarrel.rotation.x = Math.PI / 2;
  rearBarrel.rotation.y = Math.PI * 0.55;
  rearBarrel.position.z = 0.24;
  rearBarrel.castShadow = true;
  lensGroup.add(rearBarrel);

  // Knurled Control / Aperture Ring
  const controlRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.95, 0.24, 64),
    knurlMat
  );
  controlRing.rotation.x = Math.PI / 2;
  controlRing.position.z = 0.52;
  controlRing.castShadow = true;
  lensGroup.add(controlRing);

  // Smooth Satin Collar
  const midCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.99, 0.96, 0.16, 56),
    darkAnodizedMat
  );
  midCollar.rotation.x = Math.PI / 2;
  midCollar.position.z = 0.72;
  lensGroup.add(midCollar);

  // Wide Rubberized Focus Ring
  const focusRing = new THREE.Mesh(
    new THREE.CylinderGeometry(1.02, 1.01, 0.52, 64),
    knurlMat
  );
  focusRing.rotation.x = Math.PI / 2;
  focusRing.position.z = 1.06;
  focusRing.castShadow = true;
  lensGroup.add(focusRing);

  // AF/MF Switch on barrel side (+X)
  const switchBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.1, 0.34, 0.24),
    darkAnodizedMat
  );
  switchBox.position.set(0.96, 0.0, 0.54);
  lensGroup.add(switchBox);

  // Front Filter Thread / Hood Rim
  const frontBezel = new THREE.Mesh(
    new THREE.CylinderGeometry(1.01, 1.02, 0.24, 64, 1, true),
    darkAnodizedMat
  );
  frontBezel.rotation.x = Math.PI / 2;
  frontBezel.position.z = 1.44;
  frontBezel.castShadow = true;
  lensGroup.add(frontBezel);

  const frontLip = new THREE.Mesh(
    new THREE.RingGeometry(0.84, 1.01, 64),
    darkAnodizedMat
  );
  frontLip.position.z = 1.56;
  lensGroup.add(frontLip);

  // Deep dark inner barrel wall + concentric stepped optical baffles
  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 1.25, 64, 1, true),
    darkInteriorMat
  );
  innerWall.rotation.x = Math.PI / 2;
  innerWall.position.z = 0.96;
  lensGroup.add(innerWall);

  [
    { rIn: 0.76, rOut: 0.84, z: 1.42 },
    { rIn: 0.68, rOut: 0.76, z: 1.26 },
    { rIn: 0.62, rOut: 0.68, z: 1.1 },
  ].forEach((b) => {
    const baffle = new THREE.Mesh(
      new THREE.RingGeometry(b.rIn, b.rOut, 64),
      darkInteriorMat
    );
    baffle.position.z = b.z;
    lensGroup.add(baffle);
  });

  // Warm golden backlight disc behind the aperture iris
  const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.64, 48), glowMat);
  glowDisc.position.z = 0.74;
  lensGroup.add(glowDisc);

  // ------------------------------------------------------------------------
  // 3. 9-Blade Animated Aperture Iris
  // ------------------------------------------------------------------------
  const irisGroup = new THREE.Group();
  irisGroup.position.z = 0.96;
  lensGroup.add(irisGroup);

  const bladeCount = 9;
  const blades = [];
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0);
  bladeShape.quadraticCurveTo(0.3, 0.14, 0.58, 0.02);
  bladeShape.lineTo(0.5, -0.26);
  bladeShape.quadraticCurveTo(0.22, -0.18, 0, 0);

  const bladeGeo = new THREE.ShapeGeometry(bladeShape);
  const pivotRadius = 0.58;

  for (let i = 0; i < bladeCount; i++) {
    const angle = (i / bladeCount) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.set(
      Math.cos(angle) * pivotRadius,
      Math.sin(angle) * pivotRadius,
      i * 0.002
    );
    pivot.rotation.z = angle;

    const bladeMesh = new THREE.Mesh(bladeGeo, bladeMat);
    bladeMesh.rotation.z = Math.PI * 0.84;
    pivot.add(bladeMesh);
    irisGroup.add(pivot);
    blades.push(bladeMesh);
  }

  // Dual Multi-Coated Optical Glass Elements
  const frontGlass = new THREE.Mesh(
    new THREE.SphereGeometry(2.1, 48, 24, 0, Math.PI * 2, 0, 0.34),
    outerGlassMat
  );
  frontGlass.rotation.x = Math.PI / 2;
  frontGlass.position.z = -0.66;
  lensGroup.add(frontGlass);

  const innerGlass = new THREE.Mesh(
    new THREE.SphereGeometry(1.6, 48, 24, 0, Math.PI * 2, 0, 0.32),
    innerGlassMat
  );
  innerGlass.rotation.x = Math.PI / 2;
  innerGlass.position.z = -0.45;
  lensGroup.add(innerGlass);

  function setAperture(progress) {
    const t = Math.max(0, Math.min(1, progress));
    const closedAngle = Math.PI * 0.84;
    const openAngle = Math.PI * 0.44;
    const rot = closedAngle + (openAngle - closedAngle) * t;
    for (let i = 0; i < blades.length; i++) {
      blades[i].rotation.z = rot;
    }
  }

  function setGlow(opacity) {
    glowMat.opacity = Math.max(0, Math.min(1, opacity));
  }

  function dispose() {
    texturesToDispose.forEach((t) => t.dispose());
  }

  setAperture(0.16);
  setGlow(0);

  return { root, setAperture, setGlow, dispose };
}

/**
 * Initializes the Three.js scene and binds it to GSAP ScrollTrigger + Lenis.
 */
function initCameraHero3D() {
  const section = document.querySelector("#hero-camera-3d");
  const canvas = document.querySelector("#cam-hero-canvas");
  const portal = document.querySelector("#cam-hero-portal");
  const portalImg = document.querySelector("#cam-hero-portal-img");
  const portalCaption = document.querySelector("#cam-hero-portal-caption");
  const hud = document.querySelector("#cam-hero-hud");

  if (!section || !canvas) return;

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.error("[hero-camera-3d] WebGL initialization failed:", err);
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();

  let pmrem = null;
  let envTex = null;
  try {
    pmrem = new THREE.PMREMGenerator(renderer);
    envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    if ("environmentIntensity" in scene) {
      scene.environmentIntensity = 0.62;
    }
  } catch (err) {
    console.warn("[hero-camera-3d] RoomEnvironment skipped:", err);
  }

  const camera = new THREE.PerspectiveCamera(
    32,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );

  // Softbox studio lighting
  const ambient = new THREE.AmbientLight(0xffffff, 0.36);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xfffaf2, 2.75);
  keyLight.position.set(4.5, 7, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 24;
  keyLight.shadow.bias = -0.0006;
  keyLight.shadow.radius = 8;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdce6ff, 1.65);
  rimLight.position.set(-5, 3.5, -4);
  scene.add(rimLight);

  const fillLight = new THREE.DirectionalLight(0xf6f8fc, 0.72);
  fillLight.position.set(-3.5, -1, 4.5);
  scene.add(fillLight);

  const isMobileViewport = () => window.innerWidth < 768;
  const getBaseX = () => (isMobileViewport() ? -0.38 : -0.55);
  const getBaseY = () => (isMobileViewport() ? -0.22 : -0.04);

  // Soft floor contact shadow catcher
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.ShadowMaterial({ opacity: 0.16 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = isMobileViewport() ? -1.5 : -1.32;
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  const rig = buildCameraRig();
  scene.add(rig.root);

  const getBaseZ = () => {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    if (aspect < 1) {
      return Math.min(16.5, Math.max(11.5, 6.8 / Math.max(aspect, 0.42)));
    }
    return 8.6;
  };

  const state = {
    camZ: getBaseZ(),
    camX: getBaseX(),
    camY: 0.16,
    rotY: -0.34,
    rotX: 0.06,
    aperture: 0.16,
    glow: 0,
    portalRadius: 0,
    portalOpacity: 0,
    portalScale: 1.14,
    hudOpacity: 1,
    captionOpacity: 0,
    captionY: 16,
  };

  camera.position.set(state.camX, state.camY, state.camZ);

  function renderFrame(timeSec) {
    const floatY = prefersReduced
      ? 0
      : Math.sin(timeSec * 1.4) * 0.032 * (1 - state.portalOpacity);
    rig.root.position.y = getBaseY() + floatY;
    rig.root.rotation.y = state.rotY;
    rig.root.rotation.x = state.rotX;

    rig.setAperture(state.aperture);
    rig.setGlow(state.glow);

    camera.position.set(state.camX, state.camY, state.camZ);
    camera.lookAt(0.1, -0.04, 0.78);

    if (portal) {
      portal.style.opacity = state.portalOpacity.toFixed(3);
      portal.style.clipPath = `circle(${state.portalRadius.toFixed(2)}% at 50% 50%)`;
    }
    if (portalImg) {
      portalImg.style.transform = `scale(${state.portalScale.toFixed(3)})`;
    }
    if (hud) {
      hud.style.opacity = state.hudOpacity.toFixed(3);
      hud.style.pointerEvents = state.hudOpacity > 0.15 ? "" : "none";
    }
    if (portalCaption) {
      portalCaption.style.opacity = state.captionOpacity.toFixed(3);
      portalCaption.style.transform = `translateY(${state.captionY.toFixed(1)}px)`;
    }

    renderer.render(scene, camera);
  }

  function bindScrollTimeline() {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    if (!gsap || !ScrollTrigger) return false;

    gsap.registerPlugin(ScrollTrigger);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        invalidateOnRefresh: true,
      },
    });

    // Phase 1 (0 -> 0.25): Profile orbit showing grip, red accent & lens rings, then settle front-center
    tl.to(
      state,
      {
        rotY: -0.92,
        rotX: 0.08,
        hudOpacity: 0.25,
        duration: 0.14,
        ease: "power1.inOut",
      },
      0
    ).to(
      state,
      {
        rotY: 0.0,
        rotX: 0.0,
        camX: 0.14,
        camY: -0.06,
        hudOpacity: 0,
        duration: 0.16,
        ease: "power2.out",
      },
      0.14
    );

    // Phase 2 (0.28 -> 0.54): Dolly in toward the front glass element & reveal photo inside lens
    tl.to(
      state,
      {
        camZ: 3.1,
        duration: 0.26,
        ease: "power2.inOut",
      },
      0.28
    ).to(
      state,
      {
        portalOpacity: 0.95,
        portalRadius: 22,
        portalScale: 1.08,
        duration: 0.26,
        ease: "power2.out",
      },
      0.34
    );

    // Phase 3 (0.50 -> 0.72): Open 9-blade aperture iris & warm golden glow
    tl.to(
      state,
      {
        aperture: 1.0,
        glow: 0.85,
        duration: 0.22,
        ease: "power2.inOut",
      },
      0.5
    );

    // Phase 4 (0.66 -> 0.96): Push through lens portal into full-bleed wedding scene
    tl.to(
      state,
      {
        camZ: 1.9,
        portalOpacity: 1,
        portalRadius: 78,
        portalScale: 1.0,
        duration: 0.3,
        ease: "power2.inOut",
      },
      0.66
    ).to(
      state,
      {
        captionOpacity: 1,
        captionY: 0,
        duration: 0.14,
        ease: "power2.out",
      },
      0.84
    );

    return true;
  }

  if (!bindScrollTimeline()) {
    window.addEventListener("load", bindScrollTimeline, { once: true });
  }

  function onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    shadowPlane.position.y = isMobileViewport() ? -1.5 : -1.32;
    if (window.scrollY < 10) {
      state.camX = getBaseX();
      state.camZ = getBaseZ();
    }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  }
  window.addEventListener("resize", onResize);

  let rafId = 0;
  const clock = new THREE.Clock();
  function tick() {
    rafId = requestAnimationFrame(tick);
    renderFrame(clock.getElapsedTime());
  }
  tick();

  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", onResize);
    rig.dispose();
    if (pmrem) pmrem.dispose();
    if (envTex) envTex.dispose();
    renderer.dispose();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initCameraHero3D);
} else {
  initCameraHero3D();
}
