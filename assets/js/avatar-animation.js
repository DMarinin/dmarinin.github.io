import * as THREE from 'three';

export const AVATAR_ACTION_LABELS = {
  wave: 'машет рукой',
  inspect: 'изучает архив',
  review: 'проводит Design Review',
  type: 'работает с прототипом',
  point: 'показывает хронологию',
  present: 'представляет себя',
  adjustGlasses: 'поправляет очки',
  nod: 'кивает',
};

const ACTION_DURATIONS = {
  wave: 3.4,
  inspect: 4.4,
  review: 5.2,
  type: 5.6,
  point: 4.2,
  present: 3.8,
  adjustGlasses: 3.2,
  nod: 2.4,
};

const blend = (current, target, weight) => current + (target - current) * weight;

function blendRotation(joint, target, weight) {
  joint.rotation.x = blend(joint.rotation.x, target[0], weight);
  joint.rotation.y = blend(joint.rotation.y, target[1], weight);
  joint.rotation.z = blend(joint.rotation.z, target[2], weight);
}

export class AvatarAnimator {
  constructor(root, joints, eyelids) {
    this.root = root;
    this.joints = joints;
    this.eyelids = eyelids;
    this.walkWeight = 0;
    this.walkPhase = 0;
    this.action = null;
    this.nextBlink = 2.4;
    this.blinkStarted = -1;
    this.blinkHeld = false;
    this.nextIdleAction = 20;
    this.lastElapsed = 0;
  }

  playAction(name) {
    if (!ACTION_DURATIONS[name]) return false;
    this.action = { name, time: 0, duration: ACTION_DURATIONS[name] };
    return true;
  }

  stopAction() {
    this.action = null;
  }

  triggerBlink() {
    this.blinkStarted = this.lastElapsed;
    this.blinkHeld = false;
    return true;
  }

  update(delta, elapsed, walking, reducedMotion = false) {
    this.lastElapsed = elapsed;

    this.walkWeight = THREE.MathUtils.damp(this.walkWeight, walking ? 1 : 0, walking ? 9 : 7, delta);
    if (walking) this.walkPhase = (this.walkPhase + delta * 8.45) % (Math.PI * 2);
    const walk = this.walkWeight;
    const stride = Math.sin(this.walkPhase);
    const counterStride = -stride;
    const bob = Math.abs(Math.cos(this.walkPhase));
    const calm = reducedMotion ? 0.25 : 1;
    const breath = Math.sin(elapsed * 1.55) * calm;
    const weightShift = Math.sin(elapsed * 0.46) * calm;

    const {
      body, pelvis, chest, neck, head,
      leftHip, rightHip, leftKnee, rightKnee, leftAnkle, rightAnkle,
      leftShoulder, rightShoulder, leftElbow, rightElbow, leftWrist, rightWrist,
    } = this.joints;

    body.position.x = weightShift * 0.012 * (1 - walk) + stride * 0.014 * walk;
    body.position.y = breath * 0.004 * (1 - walk) + bob * 0.022 * walk * calm;
    body.rotation.y = -stride * 0.026 * walk;
    body.rotation.z = weightShift * 0.008 * (1 - walk);
    pelvis.rotation.z = stride * 0.024 * walk + weightShift * 0.012 * (1 - walk);
    chest.rotation.x = 0.045 * walk;
    chest.rotation.y = stride * 0.048 * walk;
    chest.rotation.z = -stride * 0.012 * walk;
    chest.scale.set(1 + breath * 0.003, 1 + breath * 0.005, 1 + breath * 0.009);

    leftHip.rotation.x = stride * 0.39 * walk;
    rightHip.rotation.x = counterStride * 0.39 * walk;
    leftHip.rotation.z = 0.012 + weightShift * 0.008 * (1 - walk);
    rightHip.rotation.z = -0.012 + weightShift * 0.008 * (1 - walk);
    leftKnee.rotation.x = Math.max(0, -stride) * 0.62 * walk;
    rightKnee.rotation.x = Math.max(0, stride) * 0.62 * walk;
    leftAnkle.rotation.x = -leftHip.rotation.x * 0.42 - leftKnee.rotation.x * 0.48 + stride * 0.09 * walk;
    rightAnkle.rotation.x = -rightHip.rotation.x * 0.42 - rightKnee.rotation.x * 0.48 + counterStride * 0.09 * walk;

    leftShoulder.rotation.x = counterStride * 0.3 * walk;
    rightShoulder.rotation.x = stride * 0.3 * walk;
    leftShoulder.rotation.y = 0;
    rightShoulder.rotation.y = 0;
    leftShoulder.rotation.z = 0.065;
    rightShoulder.rotation.z = -0.065;
    leftElbow.rotation.x = -0.1 - Math.max(0, stride) * 0.18 * walk;
    rightElbow.rotation.x = -0.1 - Math.max(0, counterStride) * 0.18 * walk;
    leftElbow.rotation.y = leftElbow.rotation.z = 0;
    rightElbow.rotation.y = rightElbow.rotation.z = 0;
    leftWrist.rotation.set(-0.04, 0, 0);
    rightWrist.rotation.set(-0.04, 0, 0);

    neck.rotation.x = -0.025 * walk;
    head.rotation.x = -0.035 * walk + Math.sin(elapsed * 0.62) * 0.014 * (1 - walk) * calm;
    head.rotation.y = Math.sin(elapsed * 0.43) * 0.065 * (1 - walk) * calm;
    head.rotation.z = Math.sin(elapsed * 0.31) * 0.012 * (1 - walk) * calm;

    this.updateBlink(elapsed);

    if (this.action) {
      this.action.time += delta;
      if (this.action.time >= this.action.duration) {
        this.action = null;
      } else {
        const intro = THREE.MathUtils.smoothstep(this.action.time, 0, 0.45);
        const outro = THREE.MathUtils.smoothstep(this.action.duration - this.action.time, 0, 0.65);
        this.applyAction(this.action.name, this.action.time, intro * outro);
      }
    } else if (!walking && !reducedMotion && elapsed >= this.nextIdleAction) {
      this.playAction('adjustGlasses');
      this.nextIdleAction = elapsed + 32;
    }
  }

  updateBlink(elapsed) {
    if (this.blinkStarted < 0 && elapsed >= this.nextBlink) {
      this.blinkStarted = elapsed;
      this.blinkHeld = false;
    }
    let closure = 0;
    if (this.blinkStarted >= 0) {
      const progress = (elapsed - this.blinkStarted) / 0.16;
      if (progress >= 1 && !this.blinkHeld) {
        this.blinkHeld = true;
        closure = 1;
      } else if (progress >= 1) {
        this.blinkStarted = -1;
        this.blinkHeld = false;
        this.nextBlink = elapsed + 3.1 + (Math.sin(elapsed * 2.17) + 1) * 1.35;
      } else {
        closure = Math.sin(progress * Math.PI);
      }
    }
    for (const eyelid of this.eyelids) {
      eyelid.visible = closure > 0.02;
      eyelid.scale.y = 0.1 + closure * 0.3;
    }
  }

  applyAction(name, time, weight) {
    const {
      head, leftShoulder, rightShoulder, leftElbow, rightElbow, leftWrist, rightWrist,
    } = this.joints;

    if (name === 'wave') {
      blendRotation(rightShoulder, [-0.15, 0, -1.55], weight);
      blendRotation(rightElbow, [0, 0, -1.08 + Math.sin(time * 11.5) * 0.25], weight);
      blendRotation(rightWrist, [0, 0, Math.sin(time * 11.5) * 0.36], weight);
      head.rotation.z = blend(head.rotation.z, 0.075, weight);
      head.rotation.y = blend(head.rotation.y, -0.08, weight);
      return;
    }

    if (name === 'inspect') {
      blendRotation(rightShoulder, [-0.96, -0.08, -0.16], weight);
      blendRotation(rightElbow, [-0.48, 0, 0], weight);
      blendRotation(rightWrist, [0.08, 0, 0], weight);
      head.rotation.x = blend(head.rotation.x, -0.06 + Math.sin(time * 2.1) * 0.025, weight);
      return;
    }

    if (name === 'point') {
      blendRotation(rightShoulder, [-1.2, -0.1, -0.12], weight);
      blendRotation(rightElbow, [0.04, 0, 0], weight);
      blendRotation(rightWrist, [0.08, 0, 0], weight);
      head.rotation.y = blend(head.rotation.y, -0.08, weight);
      return;
    }

    if (name === 'review') {
      blendRotation(leftShoulder, [-0.42, 0.05, 0.13], weight);
      blendRotation(rightShoulder, [-0.42, -0.05, -0.13], weight);
      blendRotation(leftElbow, [-0.9, 0, 0], weight);
      blendRotation(rightElbow, [-0.9 + Math.sin(time * 2.6) * 0.09, 0, 0], weight);
      blendRotation(rightWrist, [-0.1, Math.sin(time * 2.6) * 0.2, 0], weight);
      head.rotation.x = blend(head.rotation.x, 0.22 + Math.sin(time * 1.8) * 0.035, weight);
      return;
    }

    if (name === 'type') {
      blendRotation(leftShoulder, [-0.5, 0.06, 0.12], weight);
      blendRotation(rightShoulder, [-0.5, -0.06, -0.12], weight);
      blendRotation(leftElbow, [-1.04, 0, 0], weight);
      blendRotation(rightElbow, [-1.04, 0, 0], weight);
      blendRotation(leftWrist, [-0.14 + Math.sin(time * 12) * 0.12, 0, 0], weight);
      blendRotation(rightWrist, [-0.14 + Math.sin(time * 12 + Math.PI) * 0.12, 0, 0], weight);
      head.rotation.x = blend(head.rotation.x, 0.16, weight);
      return;
    }

    if (name === 'present') {
      blendRotation(leftShoulder, [-0.3, 0, 0.34], weight);
      blendRotation(rightShoulder, [-0.3, 0, -0.34], weight);
      blendRotation(leftElbow, [-0.58, 0.12, 0], weight);
      blendRotation(rightElbow, [-0.58, -0.12, 0], weight);
      blendRotation(leftWrist, [0.12, 0, 0.15], weight);
      blendRotation(rightWrist, [0.12, 0, -0.15], weight);
      head.rotation.x += Math.sin(time * 3.2) * 0.04 * weight;
      return;
    }

    if (name === 'adjustGlasses') {
      blendRotation(rightShoulder, [-1.12, 0, -0.22], weight);
      blendRotation(rightElbow, [-1.36, 0, 0], weight);
      blendRotation(rightWrist, [0, 0.36, 0], weight);
      head.rotation.z = blend(head.rotation.z, -0.055, weight);
      return;
    }

    if (name === 'nod') head.rotation.x += Math.sin(time * Math.PI * 2) * 0.13 * weight;
  }

  resetPose() {
    this.walkWeight = 0;
    this.action = null;
    const { body, pelvis, chest, neck, head } = this.joints;
    body.position.set(0, 0, 0);
    body.rotation.set(0, 0, 0);
    pelvis.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    chest.scale.set(1, 1, 1);
    neck.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    for (const [name, joint] of Object.entries(this.joints)) {
      if (['body', 'pelvis', 'chest', 'neck', 'head'].includes(name)) continue;
      joint.rotation.set(0, 0, 0);
    }
    this.joints.leftShoulder.rotation.z = 0.065;
    this.joints.rightShoulder.rotation.z = -0.065;
    this.joints.leftElbow.rotation.x = this.joints.rightElbow.rotation.x = -0.1;
    for (const eyelid of this.eyelids) {
      eyelid.visible = false;
      eyelid.scale.y = 0.025;
    }
  }

  getState() {
    return {
      action: this.action?.name || (this.walkWeight > 0.05 ? 'walk' : 'idle'),
      actionTime: this.action?.time || 0,
      walkWeight: this.walkWeight,
      walkPhase: this.walkPhase,
      leftHipX: this.joints.leftHip.rotation.x,
      rightKneeX: this.joints.rightKnee.rotation.x,
      rightShoulderX: this.joints.rightShoulder.rotation.x,
      rightShoulderZ: this.joints.rightShoulder.rotation.z,
      rightElbowZ: this.joints.rightElbow.rotation.z,
      rightWristX: this.joints.rightWrist.rotation.x,
      leftWristX: this.joints.leftWrist.rotation.x,
      rightWristZ: this.joints.rightWrist.rotation.z,
      leftEyelidY: this.eyelids[0].scale.y,
      headYaw: this.joints.head.rotation.y,
      bodyY: this.joints.body.position.y,
    };
  }
}
