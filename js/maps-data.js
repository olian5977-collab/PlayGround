// Layout + theme data for the additional playable maps.
// Consumed by the generic arena builder in maps.js.
import * as THREE from '../vendor/three.module.min.js';

export const METRO = {
  id: 'metro',
  bounds: { xMin: -26, xMax: 26, zMin: -20, zMax: 20 },
  spawn: { x: 0, y: 0, z: 17.5, yaw: 0 },
  menuCamera: { radius: 27, height: 12.5, target: [0, 1.2, 0] },
  theme: {
    bg: 0x031013, fog: 0x061416, fogDensity: 0.02,
    hemiSky: 0x4f7c82, hemiGround: 0x101a1c, hemiInt: 0.82,
    dirColor: 0x9fd8d8, dirInt: 0.85, dirPos: [-30, 46, -18],
    wallTex: 'dark', wallTint: 0xdcecea, floorTint: 0xc4d6d4, deckTint: 0x8fb0ae,
    woodTint: 0x8aa2a0, metalTint: 0xb8d0d0,
    accent: '#2bb5a8',
    stars: 0x8fc6c6, moonColor: 0x9fe0d8, moonPos: [-60, 58, -100],
    towerColor: 0x050c0e, winColor: 0x7fe0d0, skylineCount: 14, skylineHeight: 34
  },
  zones: [
    { x1: -9, x2: 9, z1: 8, z2: 20, name: 'TICKET HALL' },
    { x1: -13, x2: 13, z1: -8, z2: 8, name: 'CONCOURSE' },
    { x1: -26, x2: -13, z1: -8, z2: 8, name: 'WEST PLATFORM' },
    { x1: 13, x2: 26, z1: -8, z2: 8, name: 'EAST PLATFORM' },
    { x1: -26, x2: 26, z1: -20, z2: -8, name: 'SERVICE TUNNELS' }
  ],
  walls: [
    { axis: 'x', z: 20, x1: -9, x2: 9, h: 5.6 },
    { axis: 'z', x: -9, z1: 8, z2: 15.5, h: 5.6 },
    { axis: 'z', x: -9, z1: 18.5, z2: 20, h: 5.6 },
    { axis: 'z', x: 9, z1: 8, z2: 15.5, h: 5.6 },
    { axis: 'z', x: 9, z1: 18.5, z2: 20, h: 5.6 },
    { axis: 'x', z: 8, x1: -26, x2: -9, h: 5.6 },
    { axis: 'x', z: 8, x1: -9, x2: -1.5, trim: true },
    { axis: 'x', z: 8, x1: 1.5, x2: 9, trim: true },
    { axis: 'x', z: 8, x1: 9, x2: 26, h: 5.6 },
    { axis: 'z', x: -26, z1: -20, z2: -17, h: 5.6, trim: true },
    { axis: 'z', x: -26, z1: -14, z2: 2, h: 5.6, trim: true },
    { axis: 'z', x: -26, z1: 5, z2: 8, h: 5.6, trim: true },
    { axis: 'z', x: 26, z1: -20, z2: -17, h: 5.6, trim: true },
    { axis: 'z', x: 26, z1: -14, z2: 2, h: 5.6, trim: true },
    { axis: 'z', x: 26, z1: 5, z2: 8, h: 5.6, trim: true },
    { axis: 'x', z: -20, x1: -26, x2: -1.5, h: 5.6, trim: true },
    { axis: 'x', z: -20, x1: 1.5, x2: 26, h: 5.6, trim: true },
    { axis: 'z', x: -13, z1: -8, z2: -6, trim: true },
    { axis: 'z', x: -13, z1: -3, z2: -1.5 },
    { axis: 'z', x: -13, z1: 1.5, z2: 8 },
    { axis: 'z', x: 13, z1: -8, z2: -6, trim: true },
    { axis: 'z', x: 13, z1: -3, z2: -1.5 },
    { axis: 'z', x: 13, z1: 1.5, z2: 8 },
    { axis: 'x', z: -8, x1: -26, x2: -13, trim: true },
    { axis: 'x', z: -8, x1: -13, x2: -10 },
    { axis: 'x', z: -8, x1: -7, x2: -1.5 },
    { axis: 'x', z: -8, x1: 1.5, x2: 7 },
    { axis: 'x', z: -8, x1: 10, x2: 13 },
    { axis: 'x', z: -8, x1: 13, x2: 26, trim: true }
  ],
  decks: [
    { x1: -26, x2: -14.5, z1: -8, z2: -2 },
    { x1: 14.5, x2: 26, z1: -8, z2: -2 }
  ],
  railings: [
    [-26, -2, -22.5, -2], [-19.5, -2, -14.5, -2], [-14.5, -8, -14.5, -2], [-22, -8, -14.5, -8],
    [14.5, -8, 14.5, -2], [14.5, -2, 19.5, -2], [22.5, -2, 26, -2], [14.5, -8, 22, -8]
  ],
  stairs: [
    { x: -21, zTop: -2, zBottom: 3.2, yTop: 3.2, label: 'WEST MEZZANINE' },
    { x: 21, zTop: -2, zBottom: 3.2, yTop: 3.2, label: 'EAST MEZZANINE' }
  ],
  doors: [
    { id: 'door_spawn', label: 'CONCOURSE', cost: 500, x: 0, z: 8, axis: 'x', width: 3.0, face: 1 },
    { id: 'door_west', label: 'WEST PLATFORM', cost: 750, x: -13, z: 0, axis: 'z', width: 3.0, face: 1 },
    { id: 'door_east', label: 'EAST PLATFORM', cost: 750, x: 13, z: 0, axis: 'z', width: 3.0, face: -1 },
    { id: 'door_north', label: 'SERVICE TUNNELS', cost: 1000, x: 0, z: -8, axis: 'x', width: 3.0, face: 1 }
  ],
  barriers: [
    { id: 'B_spawn_w', axis: 'z', x: -9, z1: 15.5, z2: 18.5, out: [-1, 0], inside: [-7.2, 17], outside: [-11.4, 17] },
    { id: 'B_spawn_e', axis: 'z', x: 9, z1: 15.5, z2: 18.5, out: [1, 0], inside: [7.2, 17], outside: [11.4, 17] },
    { id: 'B_yard_w', axis: 'z', x: -13, z1: -6, z2: -3, out: [-1, 0], inside: [-11.2, -4.5], outside: [-15.2, -4.5] },
    { id: 'B_yard_e', axis: 'z', x: 13, z1: -6, z2: -3, out: [1, 0], inside: [11.2, -4.5], outside: [15.2, -4.5] },
    { id: 'B_yard_n', axis: 'x', x1: -10, x2: -7, z: -8, out: [0, -1], inside: [-8.5, -6.2], outside: [-8.5, -10.4] },
    { id: 'B_yard_ne', axis: 'x', x1: 7, x2: 10, z: -8, out: [0, -1], inside: [8.5, -6.2], outside: [8.5, -10.4] },
    { id: 'B_west_w', axis: 'z', x: -26, z1: 2, z2: 5, out: [-1, 0], inside: [-24.2, 3.5], outside: [-28.4, 3.5] },
    { id: 'B_east_e', axis: 'z', x: 26, z1: 2, z2: 5, out: [1, 0], inside: [24.2, 3.5], outside: [28.4, 3.5] },
    { id: 'B_north_n', axis: 'x', x1: -1.5, x2: 1.5, z: -20, out: [0, -1], inside: [0, -18.2], outside: [0, -22.4] },
    { id: 'B_north_w', axis: 'z', x: -26, z1: -17, z2: -14, out: [-1, 0], inside: [-24.2, -15.5], outside: [-28.4, -15.5] },
    { id: 'B_north_e', axis: 'z', x: 26, z1: -17, z2: -14, out: [1, 0], inside: [24.2, -15.5], outside: [28.4, -15.5] }
  ],
  spawnDoor: 'door_spawn',
  spawnBarriers: ['B_spawn_w', 'B_spawn_e'],
  perks: [
    { id: 'quickrevive', name: 'QUICK REVIVE', cost: 500, color: '#5ab0ff', hex: 0x2b7fff, x: 7.35, y: 0, z: 16.8, rotY: -Math.PI / 2, sub: 'SELF REVIVE • SOLO' },
    { id: 'speedcola', name: 'SPEED COLA', cost: 3000, color: '#6be87a', hex: 0x2fbf4a, x: 24.35, y: 0, z: 6.4, rotY: -Math.PI / 2, sub: 'FASTER RELOAD' },
    { id: 'doubletap', name: 'DOUBLE TAP', cost: 2000, color: '#ffb45c', hex: 0xff8c1a, x: -24.35, y: 0, z: 6.4, rotY: Math.PI / 2, sub: 'DOUBLE FIRE RATE' },
    { id: 'juggernog', name: 'JUGGERNOG', cost: 2500, color: '#ff6a5e', hex: 0xff2a1f, x: 20.5, y: 3.2, z: -7.2, rotY: 0, sub: 'EXTRA HEALTH' }
  ],
  wallBuys: [
    { id: 'mp5', cost: 1000, x: -12.77, y: 1.75, z: 5.2, rotY: Math.PI / 2 },
    { id: 'm16', cost: 1200, x: 12.77, y: 1.75, z: 5.2, rotY: -Math.PI / 2 },
    { id: 'ak47', cost: 1200, x: -25.77, y: 1.75, z: -5.0, rotY: Math.PI / 2 },
    { id: 'spas12', cost: 1500, x: 25.77, y: 1.75, z: -5.0, rotY: -Math.PI / 2 },
    { id: 'rpd', cost: 1500, x: 8, y: 1.75, z: -19.77, rotY: 0 }
  ],
  power: { x: -15, z: -19.72, rotY: 0 },
  box: { x: -8.6, z: 5.2, rotY: Math.PI / 2 },
  pap: { x: -20.5, y: 3.2, z: -7.25, rotY: 0 },
  crates: [
    [-7.2, 13.0, 0.9, 1, 0.2], [7.4, 12.2, 0.85, 2, -0.2],
    [-10.5, 6.5, 1.0, 2, 0.2], [10.6, 6.8, 0.95, 2, -0.3], [9.6, 7.6, 0.8, 1, 0.4],
    [-18, -13, 1.1, 2, 0.2], [15, -16, 1.0, 2, 0.3],
    [-23, -4, 0.9, 1, 0.2], [23, -4, 0.9, 1, -0.2],
    [-16.4, -6.3, 0.7, 1, 0.2, 3.2], [16.4, -6.3, 0.7, 1, -0.2, 3.2]
  ],
  barrels: [
    [-11.2, 4.2], [11.2, 4.2], [-4, -16], [4, -16.5],
    [-16.5, -5.5], [16.5, -5.5]
  ],
  sandbags: [
    [-13, -12, 2.4, 0.1], [10, -12, 2.4, -0.1],
    [-18, 5.5, 2.2, 0], [18, 5.5, 2.2, 0]
  ],
  pillars: [
    [-5, 3.5, 4.8, 0.7], [5, 3.5, 4.8, 0.7], [-5, -3.5, 4.8, 0.7], [5, -3.5, 4.8, 0.7],
    [-20, -17, 4.8, 0.8], [20, -17, 4.8, 0.8]
  ],
  pipes: [
    [-25.5, 3.5, 3.0, Math.PI / 2, 3.4], [25.5, 3.5, 3.0, Math.PI / 2, 3.4]
  ],
  bulbs: [
    [-19, 4, 2.8], [19, 4, 2.8], [-8, -14, 3.0], [8, -14, 3.0], [0, 14, 3.0]
  ],
  labels: [
    { text: 'METRO TERMINAL', x: 0, y: 3.5, z: 19.75, rotY: Math.PI, wm: 4.4, hm: 1.1, bg: '#0c1416', fg: '#d7ecea', accent: '#2bb5a8', sub: 'LINE 63 // LAST STOP' },
    { text: 'CONCOURSE', x: 0, y: 0.02, z: 1.5, rotX: -Math.PI / 2, wm: 3.2, hm: 3.2, bg: '#102022', fg: '#c6e2de', accent: '#2bb5a8', sub: 'TRANSFER LEVEL' },
    { text: 'WEST PLATFORM', x: -19.5, y: 0.02, z: 1.5, rotX: -Math.PI / 2, wm: 2.8, hm: 2.8, bg: '#102022', fg: '#c6e2de', accent: '#2bb5a8', sub: 'PLATFORM 1' },
    { text: 'EAST PLATFORM', x: 19.5, y: 0.02, z: 1.5, rotX: -Math.PI / 2, wm: 2.8, hm: 2.8, bg: '#102022', fg: '#c6e2de', accent: '#2bb5a8', sub: 'PLATFORM 2' },
    { text: 'SERVICE TUNNELS', x: 0, y: 3.55, z: -19.75, rotY: 0, wm: 3.2, hm: 0.8, bg: '#0e1416', fg: '#d5e8e5', accent: '#2bb5a8', sub: 'AUTHORIZED ONLY' },
    { text: 'PACK-A-PUNCH', x: -20.5, y: 5.35, z: -7.78, rotY: 0, wm: 2.4, hm: 0.6, bg: '#0d1716', fg: '#8dffd8', accent: '#32a98b', sub: 'REQUIRES POWER' },
    { text: 'JUGGERNOG', x: 20.5, y: 5.35, z: -7.78, rotY: 0, wm: 2.0, hm: 0.55, bg: '#1b1212', fg: '#ff9b8a', accent: '#b02a1f', sub: 'PERK MACHINE' }
  ],
  emergencyLights: [
    { x: 0, y: 3.9, z: 16.5, color: 0x35d6c0, intensity: 16, dist: 18, phase: 0.4, essential: true },
    { x: 0, y: 4.0, z: 2.5, color: 0x35d6c0, intensity: 19, dist: 22, phase: 2.1, essential: false },
    { x: 0, y: 4.1, z: -14.0, color: 0xff5a3c, intensity: 16, dist: 20, phase: 4.2, essential: false }
  ],
  poweredLights: [
    { x: 0, y: 4.2, z: 4.0, color: 0xffd6a0, intensity: 30, dist: 24 },
    { x: -19.5, y: 2.9, z: 2.0, color: 0xffd6a0, intensity: 18, dist: 16 },
    { x: 19.5, y: 2.9, z: 2.0, color: 0xffd6a0, intensity: 18, dist: 16 },
    { x: 0, y: 4.3, z: -14.5, color: 0xffd6a0, intensity: 30, dist: 26 },
    { x: -20.5, y: 5.9, z: -4.5, color: 0x7dffe0, intensity: 16, dist: 12 },
    { x: 20.5, y: 5.9, z: -4.5, color: 0xff7a66, intensity: 16, dist: 12 }
  ]
};

export const DOCKS = {
  id: 'docks',
  bounds: { xMin: -30, xMax: 30, zMin: -24, zMax: 24 },
  spawn: { x: 0, y: 0, z: 20.5, yaw: 0 },
  menuCamera: { radius: 31, height: 14, target: [0, 1.2, 0] },
  theme: {
    bg: 0x070b14, fog: 0x0a111c, fogDensity: 0.016,
    hemiSky: 0x5d7294, hemiGround: 0x1e1814, hemiInt: 0.82,
    dirColor: 0xb7c8e8, dirInt: 1.0, dirPos: [-34, 50, -26],
    wallTex: 'brick', wallTint: 0xe0cfc2, floorTint: 0xb8c0c8, deckTint: 0x9aa4ae,
    woodTint: 0xd8b98e, metalTint: 0xa8b4c0,
    accent: '#ff7a59',
    stars: 0x9fb6de, moonColor: 0xcfe0ff, moonPos: [-70, 60, -120],
    towerColor: 0x060a14, winColor: 0xffb45a, skylineCount: 18, skylineHeight: 40
  },
  zones: [
    { x1: -8, x2: 8, z1: 14, z2: 24, name: 'DOCK OFFICE' },
    { x1: -15, x2: 15, z1: -8, z2: 14, name: 'CENTRAL YARD' },
    { x1: -30, x2: -15, z1: -8, z2: 14, name: 'WEST WAREHOUSE' },
    { x1: 15, x2: 30, z1: -8, z2: 14, name: 'EAST WAREHOUSE' },
    { x1: -30, x2: 30, z1: -24, z2: -8, name: 'NORTH PIER' }
  ],
  walls: [
    { axis: 'x', z: 24, x1: -8, x2: 8, h: 5.6 },
    { axis: 'z', x: -8, z1: 14, z2: 16, h: 5.6 },
    { axis: 'z', x: -8, z1: 19, z2: 24, h: 5.6 },
    { axis: 'z', x: 8, z1: 14, z2: 16, h: 5.6 },
    { axis: 'z', x: 8, z1: 19, z2: 24, h: 5.6 },
    { axis: 'x', z: 14, x1: -30, x2: -8, h: 5.6 },
    { axis: 'x', z: 14, x1: -8, x2: -1.5, trim: true },
    { axis: 'x', z: 14, x1: 1.5, x2: 8, trim: true },
    { axis: 'x', z: 14, x1: 8, x2: 30, h: 5.6 },
    { axis: 'z', x: -30, z1: -24, z2: -20, h: 5.6, trim: true },
    { axis: 'z', x: -30, z1: -17, z2: 4, h: 5.6, trim: true },
    { axis: 'z', x: -30, z1: 7, z2: 14, h: 5.6, trim: true },
    { axis: 'z', x: 30, z1: -24, z2: -20, h: 5.6, trim: true },
    { axis: 'z', x: 30, z1: -17, z2: 4, h: 5.6, trim: true },
    { axis: 'z', x: 30, z1: 7, z2: 14, h: 5.6, trim: true },
    { axis: 'x', z: -24, x1: -30, x2: -1.5, h: 5.6, trim: true },
    { axis: 'x', z: -24, x1: 1.5, x2: 30, h: 5.6, trim: true },
    { axis: 'z', x: -15, z1: -8, z2: -6, trim: true },
    { axis: 'z', x: -15, z1: -3, z2: -1.5 },
    { axis: 'z', x: -15, z1: 1.5, z2: 14 },
    { axis: 'z', x: 15, z1: -8, z2: -6, trim: true },
    { axis: 'z', x: 15, z1: -3, z2: -1.5 },
    { axis: 'z', x: 15, z1: 1.5, z2: 14 },
    { axis: 'x', z: -8, x1: -30, x2: -15, trim: true },
    { axis: 'x', z: -8, x1: -15, x2: -12 },
    { axis: 'x', z: -8, x1: -9, x2: -1.5 },
    { axis: 'x', z: -8, x1: 1.5, x2: 9 },
    { axis: 'x', z: -8, x1: 12, x2: 15 },
    { axis: 'x', z: -8, x1: 15, x2: 30, trim: true }
  ],
  decks: [
    { x1: -30, x2: -17.5, z1: -8, z2: -1.5 },
    { x1: 17.5, x2: 30, z1: -8, z2: -1.5 }
  ],
  railings: [
    [-17.5, -8, -17.5, -1.5], [-30, -1.5, -25.5, -1.5], [-22.5, -1.5, -17.5, -1.5], [-25, -8, -17.5, -8],
    [17.5, -8, 17.5, -1.5], [17.5, -1.5, 22.5, -1.5], [25.5, -1.5, 30, -1.5], [17.5, -8, 25, -8]
  ],
  stairs: [
    { x: -24, zTop: -1.5, zBottom: 3.7, yTop: 3.2, label: 'WEST CATWALK' },
    { x: 24, zTop: -1.5, zBottom: 3.7, yTop: 3.2, label: 'EAST CATWALK' }
  ],
  doors: [
    { id: 'door_spawn', label: 'CENTRAL YARD', cost: 500, x: 0, z: 14, axis: 'x', width: 3.0, face: 1 },
    { id: 'door_west', label: 'WEST WAREHOUSE', cost: 750, x: -15, z: 0, axis: 'z', width: 3.0, face: 1 },
    { id: 'door_east', label: 'EAST WAREHOUSE', cost: 750, x: 15, z: 0, axis: 'z', width: 3.0, face: -1 },
    { id: 'door_north', label: 'NORTH PIER', cost: 1000, x: 0, z: -8, axis: 'x', width: 3.0, face: 1 }
  ],
  barriers: [
    { id: 'B_spawn_w', axis: 'z', x: -8, z1: 16, z2: 19, out: [-1, 0], inside: [-6.2, 17.5], outside: [-10.4, 17.5] },
    { id: 'B_spawn_e', axis: 'z', x: 8, z1: 16, z2: 19, out: [1, 0], inside: [6.2, 17.5], outside: [10.4, 17.5] },
    { id: 'B_yard_w', axis: 'z', x: -15, z1: -6, z2: -3, out: [-1, 0], inside: [-13.2, -4.5], outside: [-17.2, -4.5] },
    { id: 'B_yard_e', axis: 'z', x: 15, z1: -6, z2: -3, out: [1, 0], inside: [13.2, -4.5], outside: [17.2, -4.5] },
    { id: 'B_yard_n', axis: 'x', x1: -12, x2: -9, z: -8, out: [0, -1], inside: [-10.5, -6.2], outside: [-10.5, -10.4] },
    { id: 'B_yard_ne', axis: 'x', x1: 9, x2: 12, z: -8, out: [0, -1], inside: [10.5, -6.2], outside: [10.5, -10.4] },
    { id: 'B_west_w', axis: 'z', x: -30, z1: 4, z2: 7, out: [-1, 0], inside: [-28.2, 5.5], outside: [-32.4, 5.5] },
    { id: 'B_east_e', axis: 'z', x: 30, z1: 4, z2: 7, out: [1, 0], inside: [28.2, 5.5], outside: [32.4, 5.5] },
    { id: 'B_north_n', axis: 'x', x1: -1.5, x2: 1.5, z: -24, out: [0, -1], inside: [0, -22.2], outside: [0, -26.4] },
    { id: 'B_north_w', axis: 'z', x: -30, z1: -20, z2: -17, out: [-1, 0], inside: [-28.2, -18.5], outside: [-32.4, -18.5] },
    { id: 'B_north_e', axis: 'z', x: 30, z1: -20, z2: -17, out: [1, 0], inside: [28.2, -18.5], outside: [32.4, -18.5] }
  ],
  spawnDoor: 'door_spawn',
  spawnBarriers: ['B_spawn_w', 'B_spawn_e'],
  perks: [
    { id: 'quickrevive', name: 'QUICK REVIVE', cost: 500, color: '#5ab0ff', hex: 0x2b7fff, x: 6.35, y: 0, z: 19.0, rotY: -Math.PI / 2, sub: 'SELF REVIVE • SOLO' },
    { id: 'speedcola', name: 'SPEED COLA', cost: 3000, color: '#6be87a', hex: 0x2fbf4a, x: 28.35, y: 0, z: 11.5, rotY: -Math.PI / 2, sub: 'FASTER RELOAD' },
    { id: 'doubletap', name: 'DOUBLE TAP', cost: 2000, color: '#ffb45c', hex: 0xff8c1a, x: -28.35, y: 0, z: 11.5, rotY: Math.PI / 2, sub: 'DOUBLE FIRE RATE' },
    { id: 'juggernog', name: 'JUGGERNOG', cost: 2500, color: '#ff6a5e', hex: 0xff2a1f, x: 22.0, y: 3.2, z: -7.2, rotY: 0, sub: 'EXTRA HEALTH' }
  ],
  wallBuys: [
    { id: 'mp5', cost: 1000, x: -14.77, y: 1.75, z: 9.0, rotY: Math.PI / 2 },
    { id: 'm16', cost: 1200, x: 14.77, y: 1.75, z: 9.0, rotY: -Math.PI / 2 },
    { id: 'ak47', cost: 1200, x: -29.77, y: 1.75, z: -4.0, rotY: Math.PI / 2 },
    { id: 'spas12', cost: 1500, x: 29.77, y: 1.75, z: -4.0, rotY: -Math.PI / 2 },
    { id: 'rpd', cost: 1500, x: 8, y: 1.75, z: -23.77, rotY: 0 }
  ],
  power: { x: -15, z: -23.72, rotY: 0 },
  box: { x: -11.5, z: 10.2, rotY: Math.PI / 2 },
  pap: { x: -23.75, y: 3.2, z: -7.25, rotY: 0 },
  containers: [
    { x: -18, z: -17, w: 6, d: 2.6, h: 2.6, mat: 'rust' },
    { x: 15, z: -19, w: 2.6, d: 6, h: 2.6, mat: 'orange' },
    { x: -4, z: -12.5, w: 5, d: 2.5, h: 2.5, mat: 'metalDark' },
    { x: 18, z: -12, w: 4, d: 2.4, h: 2.4, mat: 'rust' },
    { x: -25.5, z: 8.5, w: 2.6, d: 5, h: 2.6, mat: 'orange' },
    { x: 25.5, z: 8.5, w: 2.6, d: 5, h: 2.6, mat: 'metalDark' }
  ],
  crates: [
    [-6.8, 22.5, 0.9, 1, 0.2], [6.5, 22.4, 0.85, 1, -0.2],
    [-12, 7.5, 1.0, 2, 0.2], [12, 7.5, 0.95, 2, -0.3], [11.2, 6.2, 0.8, 1, 0.4],
    [-20, 9, 1.1, 2, 0.2], [-21.2, 10.2, 0.85, 1, -0.3],
    [20, 9, 1.1, 2, 0.2], [21.2, 10.2, 0.85, 1, -0.3],
    [-4, -20, 1.1, 2, 0.2], [4, -20, 1.0, 2, -0.2], [24, -18, 0.9, 1, 0.3]
  ],
  barrels: [
    [-7, 19.5], [-13.5, 12], [13.5, 12], [-4, -6.8], [4, -6.8],
    [-26, -13], [-26.8, -12.2], [26, -15.5], [-28, 4], [28, 4]
  ],
  sandbags: [
    [-6, 11, 2.6, 0.1], [6, 11, 2.6, -0.1], [-18, 12, 2.4, 0.2], [18, 12, 2.4, -0.2]
  ],
  pillars: [
    [-6, 2.5, 4.8, 0.7], [6, 2.5, 4.8, 0.7], [-6, -3.5, 4.8, 0.7], [6, -3.5, 4.8, 0.7],
    [-20, -21, 4.8, 0.8], [20, -21, 4.8, 0.8]
  ],
  pipes: [
    [-29.5, 8, 3.0, Math.PI / 2, 3.4], [29.5, 8, 3.0, Math.PI / 2, 3.4]
  ],
  bulbs: [
    [-8, 4, 2.8], [8, 4, 2.8], [-8, -4, 2.8], [8, -4, 2.8],
    [-15, -14, 3.0], [15, -14, 3.0], [-22, 6, 3.0], [22, 6, 3.0]
  ],
  labels: [
    { text: 'CARGO DOCKS', x: 0, y: 3.5, z: 23.75, rotY: Math.PI, wm: 4.4, hm: 1.1, bg: '#12151a', fg: '#e0e4ea', accent: '#ff7a59', sub: 'PIER 9 // NIGHT SHIFT' },
    { text: 'CENTRAL YARD', x: 0, y: 0.02, z: 3.0, rotX: -Math.PI / 2, wm: 3.2, hm: 3.2, bg: '#161a1f', fg: '#d2d8e0', accent: '#ff7a59', sub: 'LOADING ZONE' },
    { text: 'WEST WAREHOUSE', x: -22, y: 0.02, z: 6.0, rotX: -Math.PI / 2, wm: 2.8, hm: 2.8, bg: '#161a1f', fg: '#d2d8e0', accent: '#ff7a59', sub: 'STORAGE A' },
    { text: 'EAST WAREHOUSE', x: 22, y: 0.02, z: 6.0, rotX: -Math.PI / 2, wm: 2.8, hm: 2.8, bg: '#161a1f', fg: '#d2d8e0', accent: '#ff7a59', sub: 'STORAGE B' },
    { text: 'NORTH PIER', x: 0, y: 0.02, z: -15.5, rotX: -Math.PI / 2, wm: 3.4, hm: 3.4, bg: '#14181d', fg: '#d2d8e0', accent: '#ff7a59', sub: 'BERTH 9' },
    { text: 'PACK-A-PUNCH', x: -23.75, y: 5.35, z: -7.78, rotY: 0, wm: 2.4, hm: 0.6, bg: '#0d1716', fg: '#8dffd8', accent: '#32a98b', sub: 'REQUIRES POWER' },
    { text: 'JUGGERNOG', x: 22, y: 5.35, z: -7.78, rotY: 0, wm: 2.0, hm: 0.55, bg: '#1b1212', fg: '#ff9b8a', accent: '#b02a1f', sub: 'PERK MACHINE' }
  ],
  customProps(world, h) {
    const M = world.materials;
    // dock crane on the north-west corner of the pier
    h.meshBox(world, world.group, 0.85, 9.2, 0.85, M.orange, -27.5, 4.6, -21.5);
    for (let y = 0.8; y < 9.0; y += 0.9) h.meshBox(world, world.group, 1.0, 0.08, 1.0, M.metalDark, -27.5, y, -21.5, { detail: true });
    h.meshBox(world, world.group, 13, 0.55, 0.55, M.orange, -21.5, 9.0, -21.5, { detail: true });
    h.meshBox(world, world.group, 0.08, 3.6, 0.08, M.metalDark, -15.5, 7.2, -21.5, { detail: true });
    h.meshBox(world, world.group, 0.55, 0.5, 0.55, M.metalDark, -15.5, 5.3, -21.5, { detail: true });
    h.addCollider(world, -28.0, -27.0, -22.0, -21.0, 0, 9.2, { kind: 'crane' });
    // mooring bollards along the pier
    for (const x of [-12, -6, 6, 12]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 8), M.metalDark);
      b.position.set(x, 0.3, -22.8); b.castShadow = true; world.group.add(b);
    }
  },
  emergencyLights: [
    { x: 0, y: 3.9, z: 19.5, color: 0xff5a2a, intensity: 16, dist: 18, phase: 0.4, essential: true },
    { x: 0, y: 4.0, z: 2.5, color: 0xff5a2a, intensity: 20, dist: 22, phase: 2.1, essential: false },
    { x: 0, y: 4.1, z: -15.0, color: 0xff5a2a, intensity: 16, dist: 20, phase: 4.2, essential: false }
  ],
  poweredLights: [
    { x: 0, y: 4.2, z: 6.0, color: 0xffd09a, intensity: 30, dist: 24 },
    { x: -22, y: 2.9, z: 5.0, color: 0xffd09a, intensity: 18, dist: 16 },
    { x: 22, y: 2.9, z: 5.0, color: 0xffd09a, intensity: 18, dist: 16 },
    { x: 0, y: 4.3, z: -15.5, color: 0xffd09a, intensity: 30, dist: 26 },
    { x: -24, y: 5.9, z: -4.5, color: 0x7dffe0, intensity: 16, dist: 12 },
    { x: 22, y: 5.9, z: -4.5, color: 0xff7a66, intensity: 16, dist: 12 }
  ]
};
