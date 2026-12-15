const rad=Math.PI/360
const standard=Math.tan(61*rad)

// Vertical focal length, relative to the default landscape view. Wide
// portrait frames still get at least the normal texture and mesh detail.
export function magnification(camera){
  return Math.max(1,standard/Math.tan(camera.fov*rad))
}
export function fieldOfView(open,power){
  return Math.atan(Math.tan(open*rad)/power)/rad
}
export function bearing(yaw){
  return ((-yaw*180/Math.PI)%360+360)%360
}
