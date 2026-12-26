// Aksara has a U stair with two landings at risers 6 and 10. Interpolate
// the tread centres to avoid sixteen abrupt 20 cm jumps in eye height.
export function stairSurface(x,z,floor,upperY) {
  const rise=upperY/16;
  if (floor===1 && x>=-1.984) return upperY;
  if (z<3.54 || z>5.88 || x< -2.88 || x>-.44) return floor*upperY;
  if (x< -1.984) {
    if (z<=3.855) return floor*upperY;
    return rise*(10+6*Math.min(1,Math.max(0,(5.01-z)/1.155)));
  }
  if (x< -1.39) {
    if(z<4.915) return floor*upperY;
    return rise*(6+4*(-1.39-x)/.594);
  }
  return rise*6*Math.min(1,(z-3.54)/1.5);
}

export function stairStep(here,floor,x,z,upperY) {
  const current=stairSurface(here.x,here.z,floor,upperY);
  const next=stairSurface(x,z,floor,upperY);
  // The front face of the first flight is open. Never cross its side,
  // the upper void or the railing from an adjacent part of the hall.
  if(Math.abs(current-next)>.11) return null;
  if(floor===0 && z>3.66 && z<5.88 && x>-.60 && x<-.41) return null;
  if(floor===1 && z>4.81 && x<-.89 && x>=-1.985) return null;
  if(x< -1.984 && x> -2.88 && z>3.855 && z<5.88)
    return z<4.49?1:0;
  return floor;
}

export function slidePosition(c,d) {
  if(c.floor!==d.floor) return 0;
  const u=Math.max(0,Math.min(1,(1.31-Math.hypot(c.x-d.x,c.z-d.z))/.73));
  return d.slide*u*u*(3-2*u);
}
