// v66: the one shared sun direction (game light, sky shader, water glints). weather.js moves it slowly during a match.
import * as THREE from 'three';
export const SUN_VEC=new THREE.Vector3(200,300,120).normalize();
