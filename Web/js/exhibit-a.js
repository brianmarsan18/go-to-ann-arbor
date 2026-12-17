import { QUAD, HALL, CAUGHT_DURATION, newRound, stepRound, floorAction } from './exhibit-a-floor.js';
import { streetMarker, makeFloor, disposeScene } from './exhibit-a-scene.js';
import { ExhibitAIntro } from './exhibit-a-intro.js';
import { groundHeight } from './terrain.js';

const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const COMPLETE_DURATION = 4.5;
const copy = {
  idle: ['Law Quad', 'Meet your teammate', 'Step into the maize ring to start the mock-trial heist.'],
  approach: ['Team briefing', 'Enter Hutchins Hall', '“Meet me back here with the exam envelope. The professors are in on it.” Follow the Hutchins Hall sign.'],
  find: ['Hutchins Hall  /  First floor', 'Lift the maize envelope', 'Find Classroom 100. Stay out of the orange sightlines and use the benches for cover.'],
  escape: ['Hutchins Hall  /  First floor', 'Get back to the Quad', 'Take the envelope to the green ring at the east end of the corridor.'],
  handoff: ['Law Quad', 'Find your teammate', 'Hand over the sealed envelope at the maize ring.']
};

export class ExhibitA {
  constructor(scene,cm,cameraSystem) {
    this.cm=cm;
    this.cameraSystem = cameraSystem;
    this.contact=streetMarker(scene,QUAD,groundHeight(QUAD.x,QUAD.z)+0.19,'EXHIBIT A',true);
    this.door=streetMarker(scene,HALL,groundHeight(HALL.x,HALL.z)+0.19,'HUTCHINS HALL',false);
    this.hud=document.getElementById('exhibit-a');
    this.caughtOverlay = document.getElementById('exhibit-a-caught');
    this.caughtOverlay.style.setProperty('--caught-duration', `${CAUGHT_DURATION}s`);
    this.completeOverlay = document.getElementById('exhibit-a-complete');
    this.completeOverlay.style.setProperty('--complete-duration', `${COMPLETE_DURATION}s`);
    this.actionButton=this.hud.querySelector('button[data-action]');
    this.quitButton=this.hud.querySelector('button[data-quit]');
    this.actionButton.onclick=()=>this.interact();
    this.quitButton.onclick=()=>this.reset();
    this.introSeen = false;
    this.intro = new ExhibitAIntro(() => this.finishIntro());
    this.reset();
  }
  reset(){
    this.intro.stop();
    this.phase='idle';this.round=null;this.wonTime=0;this.lastCard='';
    this.cm.entities.person.inHutchins=false;
    this.hud.hidden=true;this.door.root.visible=false;this.contact.root.visible=true;
    this.caughtOverlay.hidden = true;
    this.completeOverlay.hidden = true;
    document.body.classList.remove('in-hutchins');
  }
  get inside(){return this.phase==='floor';}
  eligible(){
    const p=this.cm.entities.person;
    return this.cm.activeMode==='person' && !p.fallen && !p.riding && !p.sitting && !p.swing && !p.chute && !p.onBus && !p.golf && !p.fishing;
  }
  prompt(){
    if(!this.eligible())return '';
    const pos=this.cm.entities.person.position;
    if(this.intro.active)return 'Skip intro';
    if(this.inside)return floorAction(this.round);
    if(this.phase==='approach' && distance(pos,HALL)<4)return 'Enter Hutchins Hall';
    if(distance(pos,QUAD)>=4.2)return '';
    if(this.phase==='idle')return 'Start Exhibit A';
    if(this.phase==='handoff')return 'Hand over envelope';
    return '';
  }
  interact(){
    if (this.intro.active) {
      this.finishIntro();
      return true;
    }
    const action=this.prompt();
    if(!action)return this.inside;
    if(this.phase==='idle')this.phase='approach';
    else if(this.phase==='approach'){
      this.floor??=makeFloor(this.cameraSystem);this.round=newRound();this.phase='floor';
      this.cm.entities.person.inHutchins=true;
      this.cm.entities.person.speed=0;
      this.cameraSystem.setCameraPreset('chase');
      this.cameraSystem.resetOrbit();
      this.cm.resetInput();
      document.body.classList.add('in-hutchins');
      if (!this.introSeen) {
        this.intro.start(this.round);
        this.hud.hidden = true;
      }
    } else if(this.inside){
      if(!this.round.carrying)this.round.carrying=true;
      else {
        this.phase='handoff';this.round=null;this.cm.entities.person.inHutchins=false;
        this.cm.resetInput();document.body.classList.remove('in-hutchins');
      }
    } else if(this.phase==='handoff'){
      this.phase='won';this.wonTime=COMPLETE_DURATION;
    }
    return true;
  }
  finishIntro() {
    this.intro.stop();
    this.introSeen = true;
  }
  update(dt,camera,aspect,paused) {
    const p=this.cm.entities.person.position;
    if(this.phase!=='idle' && (!this.eligible() || distance(p,QUAD)>180))this.reset();
    if(this.inside){
      const playingIntro = this.intro.active;
      if (playingIntro && !this.intro.update(dt, this.floor, aspect, paused)) this.finishIntro();
      if (!this.intro.active) {
        const playDt = paused || playingIntro ? 0 : dt;
        if(playDt)stepRound(this.round,playDt,this.cm.keys);
        this.floor.update(this.round,aspect,playDt);
      }
    }
    if(this.phase==='won' && !paused && (this.wonTime-=dt)<=0)this.reset();
    this.door.root.visible=this.phase==='approach';
    this.contact.root.visible=this.phase!=='approach' && !this.inside;
    for(const marker of [this.contact,this.door]){
      if(marker.root.visible){
        marker.banner.quaternion.copy(camera.quaternion);
        marker.banner.updateMatrixWorld();
      }
    }
    const caught = this.inside ? this.round.caught : 0;
    this.caughtOverlay.hidden = paused || !caught;
    if (caught) this.caughtOverlay.style.setProperty('--caught-delay', `${caught - CAUGHT_DURATION}s`);
    const complete = this.phase === 'won';
    this.completeOverlay.hidden = paused || !complete;
    if (complete) this.completeOverlay.style.setProperty('--complete-delay', `${this.wonTime - COMPLETE_DURATION}s`);
    const hidden=paused || caught || complete || this.intro.active || (this.phase==='idle' && (!this.eligible() || distance(p,QUAD)>13));
    this.hud.hidden=hidden;
    if(hidden)return;
    const card=this.inside ? this.round.carrying ? 'escape' : 'find' : this.phase;
    if(this.lastCard!==card){
      this.lastCard=card;
      const [place,title,tip]=copy[card];
      this.hud.querySelector('small').textContent=place;
      this.hud.querySelector('strong').textContent=title;
      this.hud.querySelector('p').textContent=tip;
      this.hud.dataset.card=card;
    }
    const action=this.prompt();
    this.actionButton.hidden=!action;
    if(action && this.actionButton.textContent!==action)this.actionButton.textContent=action;
    this.quitButton.hidden=this.phase==='idle';
  }
  dispose(){this.reset();this.intro.skip.onclick=null;this.actionButton.onclick=this.quitButton.onclick=null;disposeScene(this.contact.root);disposeScene(this.door.root);if(this.floor)disposeScene(this.floor.scene);}
}
