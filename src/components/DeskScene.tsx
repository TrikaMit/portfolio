import { useEffect, useRef } from 'react'
import {
  AnimationMixer,
  Box3,
  BufferGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  HemisphereLight,
  LoopRepeat,
  MathUtils,
  Mesh,
  Object3D,
  PerspectiveCamera,
  Plane,
  Quaternion,
  Scene,
  Sphere,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import modelUrl from '@/assets/coding-at-her-desk.glb?url'

// Hands are one mesh each, so the clip's tap is a small wrist pitch.
// Scale that pitch so the typing still reads at the size of the hero.
const TYPING_AMP = 5.2
const TYPING_LIFT = 0.18
const STILL_TIME = 0.3

const SCREEN_SPEED: Record<string, number> = {
  monitor_left: 0.052,
  monitor_right: 0.037,
  laptop: 0.029,
}
const CODE_BAR = /_(pink|blue|green|yellow|white|orange)$/

const STEAM_COUNT = 3
const STEAM_CYCLE = 2.7
const STEAM_RISE = 0.46
const STEAM_SQUASH = 0.42
const STEAM_PIVOT = 0.104

// Camera offset in the person's own frame: mug side, behind the face, and up.
// Measured on this file: gaze from the eyes to the monitors is (0, 0, −1),
// right is (1, 0, 0), and the scrunchie sits behind the eyes.
const VIEW_SIDE = 0.95
const VIEW_BACK = 1.05
const VIEW_UP = 0.72
const VIEW_FOV = 32

type ScreenScroll = {
  pages: [Group, Group]
  height: number
  speed: number
}

type Wisp = {
  mesh: Mesh
  material: Material
  phase: number
  baseOpacity: number
}

type Steam = {
  wisps: Wisp[]
  rest: Vector3
  bakedScale: Vector3
}

type Hand = {
  node: Object3D
  rest: Quaternion
  restY: number
}

type DeskView = {
  camera: PerspectiveCamera
  look: Vector3
  offset: Vector3
  radius: number
  key: DirectionalLight
  fill: DirectionalLight
  right: Vector3
  sideSign: number
}

function isMesh(obj: Object3D): obj is Mesh {
  return (obj as Mesh).isMesh
}

function meshMaterials(mesh: Mesh): Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material]
}

function disposeObject(root: Object3D) {
  const geometries = new Set<BufferGeometry>()
  const materials = new Set<Material>()
  root.traverse((obj) => {
    if (!isMesh(obj)) return
    geometries.add(obj.geometry)
    for (const material of meshMaterials(obj)) materials.add(material)
  })
  for (const geometry of geometries) geometry.dispose()
  for (const material of materials) material.dispose()
}

function setupScreen(screen: Object3D, speed: number): ScreenScroll | null {
  const glass = screen.getObjectByName(`${screen.name}_glass`)
  if (!glass || !isMesh(glass)) return null
  if (!glass.geometry.boundingBox) glass.geometry.computeBoundingBox()
  const bounds = glass.geometry.boundingBox
  if (!bounds) return null
  const y0 = bounds.min.y
  const y1 = bounds.max.y
  const height = y1 - y0
  if (height < 1e-4) return null

  const bars: Mesh[] = []
  for (const child of [...screen.children]) {
    if (!CODE_BAR.test(child.name) || !isMesh(child)) continue
    const clones = meshMaterials(child).map((material) => material.clone())
    child.material = clones.length === 1 ? clones[0] : clones
    bars.push(child)
  }
  if (bars.length === 0) return null

  const page = new Group()
  page.name = `${screen.name}-code`
  screen.add(page)
  for (const bar of bars) page.attach(bar)

  const copy = page.clone(true)
  copy.name = `${screen.name}-code-copy`
  screen.add(copy)

  screen.updateWorldMatrix(true, false)
  const top = new Plane()
  const bottom = new Plane()
  top.setFromNormalAndCoplanarPoint(
    new Vector3(0, -1, 0).transformDirection(screen.matrixWorld),
    screen.localToWorld(new Vector3(0, y1, 0)),
  )
  bottom.setFromNormalAndCoplanarPoint(
    new Vector3(0, 1, 0).transformDirection(screen.matrixWorld),
    screen.localToWorld(new Vector3(0, y0, 0)),
  )
  for (const bar of bars) {
    for (const material of meshMaterials(bar)) material.clippingPlanes = [top, bottom]
  }

  return { pages: [page, copy], height, speed }
}

function setupSteam(root: Object3D): Steam | null {
  const steam = root.getObjectByName('steam')
  if (!steam || !isMesh(steam) || !steam.parent) return null
  const source = meshMaterials(steam)[0]
  const rest = steam.position.clone()
  const wisps: Wisp[] = []
  for (let i = 0; i < STEAM_COUNT; i++) {
    const mesh = i === 0 ? steam : (steam.clone(true) as Mesh)
    const material = source.clone()
    material.transparent = true
    material.depthWrite = false
    material.side = DoubleSide
    mesh.material = material
    mesh.renderOrder = 2
    if (i !== 0) {
      mesh.name = `steam-wisp-${i}`
      steam.parent.add(mesh)
    }
    wisps.push({
      mesh,
      material,
      phase: i / STEAM_COUNT,
      baseOpacity: source.opacity > 0 ? source.opacity : 0.38,
    })
  }
  return { wisps, rest, bakedScale: new Vector3() }
}

function tickScreens(screens: ScreenScroll[], time: number) {
  for (const screen of screens) {
    const y = (time * screen.speed) % screen.height
    screen.pages[0].position.y = y
    screen.pages[1].position.y = y - screen.height
  }
}

function tickSteam(steam: Steam, time: number) {
  const source = steam.wisps[0].mesh
  steam.bakedScale.copy(source.scale)
  for (const wisp of steam.wisps) {
    const phase = (time / STEAM_CYCLE + wisp.phase) % 1
    // Squash toward the coffee surface, then let the short puff rise and fade.
    wisp.mesh.position.copy(steam.rest)
    wisp.mesh.position.y += STEAM_PIVOT * (1 - STEAM_SQUASH) + phase * STEAM_RISE
    wisp.mesh.quaternion.copy(source.quaternion)
    wisp.mesh.scale.copy(steam.bakedScale).multiplyScalar(0.78 + phase * 0.5)
    wisp.mesh.scale.y = steam.bakedScale.y * STEAM_SQUASH
    let fade = 1
    if (phase < 0.12) fade = phase / 0.12
    else if (phase > 0.48) fade = (1 - phase) / 0.52
    wisp.material.opacity = Math.min(0.88, wisp.baseOpacity * fade * 2.5)
  }
}

function amplifyTyping(hand: Hand, delta: Quaternion) {
  delta.copy(hand.rest).invert().multiply(hand.node.quaternion)
  delta.x *= TYPING_AMP
  delta.z *= TYPING_AMP
  delta.normalize()
  hand.node.quaternion.copy(hand.rest).multiply(delta)
  hand.node.position.y = hand.restY + Math.max(0, delta.x) * TYPING_LIFT
}

function fitView(view: DeskView, aspect: number) {
  const { camera } = view
  camera.aspect = Math.max(aspect, 0.2)
  const vHalf = MathUtils.degToRad(camera.fov) / 2
  const hHalf = Math.atan(Math.tan(vHalf) * camera.aspect)
  const dist = (view.radius / Math.sin(Math.min(vHalf, hHalf))) * 1.08
  camera.position.copy(view.look).addScaledVector(view.offset, dist)
  camera.near = Math.max(0.05, (dist - view.radius) * 0.3)
  camera.far = dist + view.radius * 6
  camera.lookAt(view.look)
  camera.updateProjectionMatrix()
  view.key.position.copy(camera.position)
  view.key.position.y += view.radius * 0.35
  view.key.target.position.copy(view.look)
  view.fill.position.copy(view.look).addScaledVector(view.right, -view.sideSign * view.radius * 1.2)
  view.fill.position.y += view.radius * 0.15
  view.fill.target.position.copy(view.look)
}

function measureView(root: Object3D, camera: PerspectiveCamera, key: DirectionalLight, fill: DirectionalLight): DeskView {
  const up = new Vector3(0, 1, 0)
  const gaze = new Vector3(0, 0, -1)
  const right = new Vector3(1, 0, 0)
  const eyeMid = new Vector3()
  const eyeLeft = root.getObjectByName('eye_left')
  const eyeRight = root.getObjectByName('eye_right')
  const screenLeft = root.getObjectByName('monitor_left_glass')
  const screenRight = root.getObjectByName('monitor_right_glass')

  if (eyeLeft && eyeRight && screenLeft && screenRight) {
    const tmp = new Vector3()
    eyeLeft.getWorldPosition(eyeMid)
    eyeRight.getWorldPosition(tmp)
    eyeMid.add(tmp).multiplyScalar(0.5)

    const screenMid = new Box3().setFromObject(screenLeft)
    screenMid.union(new Box3().setFromObject(screenRight))
    const screenCenter = screenMid.getCenter(new Vector3())
    gaze.subVectors(screenCenter, eyeMid)
    gaze.y = 0
    if (gaze.lengthSq() < 1e-8) gaze.set(0, 0, -1)
    gaze.normalize()
    // forward × up = right. On this model that is world +x, the hand_right side.
    right.crossVectors(gaze, up).normalize()
  }

  let sideSign = -1
  const mug = root.getObjectByName('mug')
  if (mug && eyeLeft) {
    const mugSide = new Vector3()
    mug.getWorldPosition(mugSide)
    sideSign = mugSide.sub(eyeMid).dot(right) >= 0 ? 1 : -1
  }

  const frame = new Box3()
  root.traverse((obj) => {
    if (!isMesh(obj) || obj.name === 'floor') return
    frame.union(new Box3().setFromObject(obj))
  })
  if (frame.isEmpty()) frame.setFromObject(root)

  const sphere = frame.getBoundingSphere(new Sphere())
  const offset = new Vector3()
    .addScaledVector(right, sideSign * VIEW_SIDE)
    .addScaledVector(gaze, -VIEW_BACK)
    .addScaledVector(up, VIEW_UP)
    .normalize()

  camera.fov = VIEW_FOV
  return {
    camera,
    look: sphere.center.clone(),
    offset,
    radius: sphere.radius,
    key,
    fill,
    right: right.clone(),
    sideSign,
  }
}

export default function DeskScene({ className }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    let renderer: WebGLRenderer
    try {
      renderer = new WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      return
    }

    renderer.setClearColor(0x000000, 0)
    renderer.outputColorSpace = SRGBColorSpace
    renderer.localClippingEnabled = true
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.domElement.setAttribute('aria-hidden', 'true')
    host.append(renderer.domElement)

    const scene = new Scene()
    const camera = new PerspectiveCamera(VIEW_FOV, 1, 0.1, 50)
    const hemi = new HemisphereLight(0xf6f7f2, 0xc5cfc6, 1.05)
    const key = new DirectionalLight(0xfff6ec, 2.15)
    const fill = new DirectionalLight(0xdfe8e2, 0.55)
    scene.add(hemi, key, key.target, fill, fill.target)

    let cancelled = false
    let raf = 0
    let elapsed = 0
    let last = 0
    let reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let seeing = true
    let view: DeskView | null = null
    let root: Object3D | null = null
    let mixer: AnimationMixer | null = null
    const hands: Hand[] = []
    const screens: ScreenScroll[] = []
    let steam: Steam | null = null
    const delta = new Quaternion()

    const paint = () => {
      if (!view) return
      const width = host.clientWidth
      const height = host.clientHeight
      if (width < 2 || height < 2) return
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(width, height, false)
      fitView(view, width / height)
      renderer.render(scene, camera)
      host.dataset.ready = ''
    }

    const apply = (time: number, step: number) => {
      mixer?.update(step)
      for (const hand of hands) amplifyTyping(hand, delta)
      tickScreens(screens, time)
      if (steam) tickSteam(steam, time)
    }

    const stop = () => {
      if (raf === 0) return
      cancelAnimationFrame(raf)
      raf = 0
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const step = Math.min(0.05, (now - last) / 1000)
      last = now
      elapsed += step
      apply(elapsed, step)
      renderer.render(scene, camera)
    }

    const start = () => {
      if (raf !== 0 || !root) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }

    const sync = () => {
      if (reduced || !seeing || document.hidden) stop()
      else start()
    }

    const poseStill = () => {
      if (!mixer) return
      mixer.setTime(STILL_TIME)
      elapsed = STILL_TIME
      apply(STILL_TIME, 0)
      paint()
    }

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => {
      reduced = motion.matches
      if (reduced) poseStill()
      sync()
    }
    const onVis = () => sync()
    motion.addEventListener('change', onMotion)
    document.addEventListener('visibilitychange', onVis)

    const resizeObserver = new ResizeObserver(() => paint())
    resizeObserver.observe(host)
    const intersection = new IntersectionObserver(([entry]) => {
      seeing = entry.isIntersecting
      sync()
    })
    intersection.observe(host)

    const loader = new GLTFLoader()
    loader.load(
      modelUrl,
      (gltf) => {
        if (cancelled) {
          disposeObject(gltf.scene)
          return
        }
        root = gltf.scene
        scene.add(root)
        scene.updateMatrixWorld(true)

        for (const name of Object.keys(SCREEN_SPEED)) {
          const screen = root.getObjectByName(name)
          if (!screen) continue
          const scroll = setupScreen(screen, SCREEN_SPEED[name])
          if (scroll) screens.push(scroll)
        }
        steam = setupSteam(root)

        for (const name of ['hand_right', 'hand_left']) {
          const node = root.getObjectByName(name)
          if (!node) continue
          hands.push({ node, rest: node.quaternion.clone(), restY: node.position.y })
        }

        const clip = gltf.animations.find((item) => item.name === 'TypingAndSteam') ?? gltf.animations[0]
        mixer = new AnimationMixer(root)
        if (clip) {
          const typing = mixer.clipAction(clip)
          typing.setLoop(LoopRepeat, Infinity)
          typing.play()
        }

        view = measureView(root, camera, key, fill)
        if (reduced) poseStill()
        else {
          apply(0, 0)
          paint()
          sync()
        }
      },
      undefined,
      () => {
        // Leave the empty frame. The resume still reads without the model.
      },
    )

    return () => {
      cancelled = true
      stop()
      resizeObserver.disconnect()
      intersection.disconnect()
      motion.removeEventListener('change', onMotion)
      document.removeEventListener('visibilitychange', onVis)
      if (root) disposeObject(root)
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <div
      ref={hostRef}
      className={className}
      data-desk-scene
      role="img"
      aria-label="Trika typing at her desk, with code moving on the screens and steam rising from a mug"
    />
  )
}
