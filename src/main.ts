import './styles.css';
import { GameController } from './engine/GameController';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
if (canvas) {
  new GameController(canvas);
}
