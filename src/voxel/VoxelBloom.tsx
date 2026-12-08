import React, { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { VignetteShader } from "three/examples/jsm/shaders/VignetteShader.js";

/**
 * Pós-processamento da cena voxel. Assume o desenho do quadro: o `useFrame` com
 * prioridade 1 faz o R3F parar de renderizar sozinho, e o ThreeCanvas do Remotion
 * chama `advance()` a cada quadro, então o composer roda uma vez por quadro do vídeo.
 *
 * Ordem: cena (MSAA 4x, HalfFloat) -> oclusão de contato (GTAO, opcional) ->
 * UnrealBloom (só o que passa do limiar em luz linear: emissivos, luzes, reflexos)
 * -> OutputPass (tone mapping ACES Filmic + sRGB, com a exposição da VoxelCamera)
 * -> vinheta leve.
 */
export type BloomSettings = {
  /** força do brilho (0 = desligado) */
  strength: number;
  /** espalhamento (0 a 1) */
  radius: number;
  /** luminância linear a partir da qual brilha (antes do tone mapping); ~0.85+ = seletivo */
  threshold: number;
};

/**
 * Gradação de cor em sRGB, depois do tone mapping: `lift` clareia as sombras em direção
 * a uma cor (pretos pastel), `saturation` 1 = neutro, `tint` multiplica tudo (cor do filme)
 * com a força `tintAmount`.
 */
export type ColorGrade = { lift?: [number, number, number]; saturation?: number; tint?: string; tintAmount?: number };

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    lift: { value: new THREE.Vector3(0, 0, 0) },
    saturation: { value: 1 },
    tint: { value: new THREE.Color("#ffffff") },
    tintAmount: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec3 lift; uniform float saturation; uniform vec3 tint; uniform float tintAmount;
    varying vec2 vUv;
    void main() {
      vec4 t = texture2D(tDiffuse, vUv);
      vec3 c = t.rgb + (1.0 - t.rgb) * lift;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, saturation);
      c = mix(c, c * tint, tintAmount);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), t.a);
    }`,
};

export type PostSettings = BloomSettings & {
  /** escurecimento das bordas (0 = sem vinheta) */
  vignette?: number;
  /** gradação de cor final (ex.: pretos pastel para um visual mais fofo) */
  grade?: ColorGrade;
  /** oclusão de ambiente em tela: sombra de contato na base dos blocos e nos cantos (0 = desligada) */
  ao?: number;
};

export const VoxelBloom: React.FC<PostSettings> = ({ strength, radius, threshold, vignette = 0, ao = 0, grade }) => {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const comAO = ao > 0;

  const { composer, bloom, vinheta, oclusao, cor } = useMemo(() => {
    const c = new EffectComposer(gl);
    // sem isso o quadro perde o antialias (o MSAA do canvas não vale para render targets)
    c.renderTarget1.samples = 4;
    c.renderTarget2.samples = 4;
    c.setPixelRatio(gl.getPixelRatio());
    c.setSize(width, height);
    c.addPass(new RenderPass(scene, camera));
    let o: GTAOPass | null = null;
    if (comAO) {
      o = new GTAOPass(scene, camera, width, height);
      o.output = GTAOPass.OUTPUT.Default;
      o.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.6, thickness: 1.2, scale: 1, samples: 12 });
      o.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
      c.addPass(o);
    }
    const b = new UnrealBloomPass(new THREE.Vector2(width, height), 0, 0, 1);
    c.addPass(b);
    c.addPass(new OutputPass());
    const g = new ShaderPass(GradeShader);
    c.addPass(g);
    const v = new ShaderPass(VignetteShader);
    c.addPass(v);
    return { composer: c, bloom: b, vinheta: v, oclusao: o, cor: g };
  }, [gl, scene, camera, width, height, comAO]);

  useEffect(() => () => composer.dispose(), [composer]);

  gl.toneMapping = THREE.ACESFilmicToneMapping;
  bloom.strength = strength;
  bloom.radius = radius;
  bloom.threshold = threshold;
  bloom.enabled = strength > 0;
  vinheta.enabled = vignette > 0;
  vinheta.uniforms.offset.value = 1.0;
  vinheta.uniforms.darkness.value = vignette;
  if (oclusao) oclusao.blendIntensity = ao;
  cor.enabled = !!grade;
  if (grade) {
    cor.uniforms.lift.value.set(...(grade.lift ?? [0, 0, 0]));
    cor.uniforms.saturation.value = grade.saturation ?? 1;
    cor.uniforms.tint.value.set(grade.tint ?? "#ffffff");
    cor.uniforms.tintAmount.value = grade.tintAmount ?? 0;
  }

  useFrame(() => {
    composer.render();
  }, 1);

  return null;
};
