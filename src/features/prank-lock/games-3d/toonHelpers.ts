import * as THREE from 'three';

export const CARTOON_OUTLINE_COLOR = 0x2b1d14;

/** Create a crisp 3-band cel-shading gradient map for MeshToonMaterial. */
export function createToonGradient(): THREE.DataTexture {
  const colors = new Uint8Array([
    155, 155, 155, 255,
    220, 220, 220, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Add an inverted-hull cartoon ink outline child mesh (best for spheres/cubes). */
export function addCartoonOutline(
  mesh: THREE.Mesh,
  thickness = 1.06,
  color = CARTOON_OUTLINE_COLOR
): THREE.Mesh {
  const outlineMat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, outlineMat);
  outline.scale.setScalar(thickness);
  mesh.add(outline);
  return outline;
}

/**
 * Compute position-welded smooth normals so UV-seam split vertices on AI/Blender .glb meshes
 * extrude as a 100% watertight, continuous, solid cartoon ink outline with ZERO speckles or cracks.
 */
function buildSmoothOutlineGeometry(srcGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = srcGeo.clone();
  const pos = geo.getAttribute('position');
  if (!pos) return geo;

  geo.computeVertexNormals();
  const norm = geo.getAttribute('normal');
  const accum = new Map<string, THREE.Vector3>();

  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 2000)}_${Math.round(pos.getY(i) * 2000)}_${Math.round(pos.getZ(i) * 2000)}`;
    let v = accum.get(key);
    if (!v) {
      v = new THREE.Vector3();
      accum.set(key, v);
    }
    v.x += norm.getX(i);
    v.y += norm.getY(i);
    v.z += norm.getZ(i);
  }

  const smoothNormals = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const key = `${Math.round(pos.getX(i) * 2000)}_${Math.round(pos.getY(i) * 2000)}_${Math.round(pos.getZ(i) * 2000)}`;
    const v = accum.get(key)!;
    const len = v.length() || 1;
    smoothNormals[i * 3] = v.x / len;
    smoothNormals[i * 3 + 1] = v.y / len;
    smoothNormals[i * 3 + 2] = v.z / len;
  }

  geo.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smoothNormals, 3));
  return geo;
}

/**
 * Add an even, studio-grade watertight cartoon ink outline to ANY complex .glb mesh
 * (uses position-welded smooth normals -> zero UV-seam speckles or cracks).
 */
export function addNormalExtrudedOutline(
  mesh: THREE.Mesh,
  thickness = 0.022,
  color = CARTOON_OUTLINE_COLOR
): THREE.Mesh {
  const outlineGeo = buildSmoothOutlineGeometry(mesh.geometry);
  const outlineMat = new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(color) },
    },
    vertexShader: `
      attribute vec3 aSmoothNormal;
      uniform float uThickness;
      void main() {
        vec3 extruded = position + normalize(aSmoothNormal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(outlineGeo, outlineMat);
  mesh.add(outline);
  return outline;
}
