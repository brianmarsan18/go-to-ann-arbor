export function walkPedestrian(p, keys, dt, swimming = false) {
  const maxSpeed = swimming ? 2.6 : 8.2;
  const turnRate = swimming ? 1.7 : 2.6;

  let targetSpeed = 0;
  if (keys.forward) targetSpeed = maxSpeed * keys.forward;
  else if (keys.backward) targetSpeed = -maxSpeed * 0.65 * keys.backward;

  if (keys.left) p.heading += turnRate * dt * keys.left;
  if (keys.right) p.heading -= turnRate * dt * keys.right;

  const accelerating = Math.abs(targetSpeed) > Math.abs(p.speed) && p.speed * targetSpeed >= 0;
  const acceleration = accelerating ? 5.5 * Math.abs(targetSpeed) / maxSpeed : 12;
  // flying off a swing (leaveSwing), they carry its speed until they land
  if (p.launched && !p.jumping) p.launched = false;
  if (!p.launched) p.speed += Math.max(-acceleration * dt, Math.min(acceleration * dt, targetSpeed - p.speed));

}

export function jumpPedestrian(p, keys, dt, groundY) {
  const JumpLeadTime = 0.085;
  // on their feet (within the step the fall below allows for: running down a hill the body trails the ground a
  // little, eased down to it)
  if (keys.up && p.position.y <= groundY + 0.3 && !p.jumping && !(p.jumpPrep > 0)) {
    p.jumpPrep = JumpLeadTime;
  }
  if (p.jumpPrep > 0) {
    p.jumpPrep = Math.max(0, p.jumpPrep - dt);
    p.position.y += (groundY - p.position.y) * (1 - Math.exp(-dt * 18));
    if (Math.abs(groundY - p.position.y) < 1e-3) p.position.y = groundY;
    if (p.jumpPrep === 0) {
    p.verticalVel = 5.2;
    p.jumping = true;
    }
  }
  if (p.jumping || p.position.y > groundY + 0.3) {
    if (p.position.y > groundY + 0.3) {
    p.jumping = true;
    p.jumpPrep = 0;
    }
    p.verticalVel -= 14.5 * dt;
    p.position.y += p.verticalVel * dt;
    if (p.position.y <= groundY) {
    p.position.y = groundY;
    p.verticalVel = 0;
    p.jumping = false;
    }
  } else if (!(p.jumpPrep > 0)) {
    // Stepping up or down ordinary 0.22 m curbs stays grounded so the IK footsteps carry the body smoothly
    p.position.y += (groundY - p.position.y) * (1 - Math.exp(-dt * 18));
    if (Math.abs(groundY - p.position.y) < 1e-3) p.position.y = groundY;
    p.verticalVel = 0;
    p.jumping = false;
  }
}
