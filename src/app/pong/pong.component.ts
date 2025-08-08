import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  Inject,
  Input,
  OnDestroy,
  PLATFORM_ID,
  ViewChild,
  NgZone,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-pong',
  templateUrl: './pong.component.html',
  styleUrls: ['./pong.component.scss'],
  standalone: true,
})
export class PongComponent implements AfterViewInit, OnDestroy {
  @Input() canvasWidth = 800;
  @Input() canvasHeight = 600;

  @ViewChild('canvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  private ctx!: CanvasRenderingContext2D;
  private animationFrameId: any;

  private paddleWidth = 20;
  private paddleHeight = 100;
  private paddleSpeed = 10;

  private player1 = { x: 0, y: 0, color: 'red' };
  private player2 = { x: 0, y: 0, color: 'blue' };

  private ball = {
    x: 0,
    y: 0,
    radius: 10,
    speedX: 0,
    speedY: 0,
    speedIncrement: 0.05,
    maxSpeed: 12,
  };

  private score1 = 0;
  private score2 = 0;

  private keysPressed = new Set<string>();

  private isBrowser: boolean;

  constructor(
    @Inject(PLATFORM_ID) private platformId: Object,
    private ngZone: NgZone
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngAfterViewInit() {
    if (!this.isBrowser) return;

    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;

    this.setCanvasSize();
    this.resetPositions();
    this.resetBall();

    // Run animation outside Angular to avoid triggering change detection repeatedly
    this.ngZone.runOutsideAngular(() => {
      this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
    });
  }

  ngOnDestroy() {
    if (!this.isBrowser) return;

    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  private setCanvasSize() {
    if (!this.isBrowser) return;

    const canvas = this.canvasRef.nativeElement;
    canvas.width = this.canvasWidth;
    canvas.height = this.canvasHeight;
  }

  private resetPositions() {
    this.player1.x = 10;
    this.player1.y = this.canvasHeight / 2 - this.paddleHeight / 2;

    this.player2.x = this.canvasWidth - this.paddleWidth - 10;
    this.player2.y = this.canvasHeight / 2 - this.paddleHeight / 2;
  }

  private resetBall() {
    this.ball.x = this.canvasWidth / 2;
    this.ball.y = this.canvasHeight / 2;

    const angle = (Math.random() * Math.PI) / 4 - Math.PI / 8; // ±22.5 degrees
    const direction = Math.random() < 0.5 ? -1 : 1;
    this.ball.speedX = direction * 5 * Math.cos(angle);
    this.ball.speedY = 5 * Math.sin(angle);
  }

  private gameLoop() {
    if (!this.isBrowser) return;

    this.update();
    this.draw();

    this.animationFrameId = requestAnimationFrame(() => this.gameLoop());
  }

  private update() {
    // Player 1 controls: W,S,A,D
    if (this.keysPressed.has('w')) this.player1.y = Math.max(0, this.player1.y - this.paddleSpeed);
    if (this.keysPressed.has('s')) this.player1.y = Math.min(this.canvasHeight - this.paddleHeight, this.player1.y + this.paddleSpeed);
    if (this.keysPressed.has('a')) this.player1.x = Math.max(0, this.player1.x - this.paddleSpeed);
    if (this.keysPressed.has('d')) this.player1.x = Math.min(this.canvasWidth / 2 - this.paddleWidth, this.player1.x + this.paddleSpeed);

    // Player 2 controls: Arrow keys
    if (this.keysPressed.has('arrowup')) this.player2.y = Math.max(0, this.player2.y - this.paddleSpeed);
    if (this.keysPressed.has('arrowdown')) this.player2.y = Math.min(this.canvasHeight - this.paddleHeight, this.player2.y + this.paddleSpeed);
    if (this.keysPressed.has('arrowleft')) this.player2.x = Math.max(this.canvasWidth / 2, this.player2.x - this.paddleSpeed);
    if (this.keysPressed.has('arrowright')) this.player2.x = Math.min(this.canvasWidth - this.paddleWidth, this.player2.x + this.paddleSpeed);

    // Move ball
    this.ball.x += this.ball.speedX;
    this.ball.y += this.ball.speedY;

    // Speed up ball during rally
    const speedMag = Math.sqrt(this.ball.speedX ** 2 + this.ball.speedY ** 2);
    if (speedMag < this.ball.maxSpeed) {
      this.ball.speedX *= 1 + this.ball.speedIncrement;
      this.ball.speedY *= 1 + this.ball.speedIncrement;
    }

    // Collide with top/bottom
    if (this.ball.y - this.ball.radius < 0) {
      this.ball.y = this.ball.radius;
      this.ball.speedY = -this.ball.speedY;
    }
    if (this.ball.y + this.ball.radius > this.canvasHeight) {
      this.ball.y = this.canvasHeight - this.ball.radius;
      this.ball.speedY = -this.ball.speedY;
    }

    // Collide with paddles
    if (this.checkCollision(this.player1)) {
      this.ball.x = this.player1.x + this.paddleWidth + this.ball.radius;
      this.ball.speedX = Math.abs(this.ball.speedX);
      this.randomizeBallYSpeed();
    }
    if (this.checkCollision(this.player2)) {
      this.ball.x = this.player2.x - this.ball.radius;
      this.ball.speedX = -Math.abs(this.ball.speedX);
      this.randomizeBallYSpeed();
    }

    // Score
    if (this.ball.x - this.ball.radius < 0) {
      this.score2++;
      this.resetPositions();
      this.resetBall();
    }
    if (this.ball.x + this.ball.radius > this.canvasWidth) {
      this.score1++;
      this.resetPositions();
      this.resetBall();
    }
  }

  private checkCollision(paddle: { x: number; y: number; color: string }): boolean {
    return (
      this.ball.x - this.ball.radius < paddle.x + this.paddleWidth &&
      this.ball.x + this.ball.radius > paddle.x &&
      this.ball.y + this.ball.radius > paddle.y &&
      this.ball.y - this.ball.radius < paddle.y + this.paddleHeight
    );
  }

  private randomizeBallYSpeed() {
    const variation = (Math.random() - 0.5) * 4;
    this.ball.speedY += variation;
  }

  private draw() {
    if (!this.isBrowser) return;

    this.ctx.clearRect(0, 0, this.canvasWidth, this.canvasHeight);

    this.ctx.fillStyle = 'black';
    this.ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);

    this.ctx.fillStyle = 'white';
    this.ctx.font = '30px monospace';
    this.ctx.fillText(`Player 1: ${this.score1}`, 20, 40);
    this.ctx.fillText(`Player 2: ${this.score2}`, this.canvasWidth - 180, 40);

    this.drawPaddle(this.player1);
    this.drawPaddle(this.player2);

    this.ctx.beginPath();
    this.ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
    this.ctx.fillStyle = 'white';
    this.ctx.fill();
    this.ctx.closePath();
  }

  private drawPaddle(paddle: { x: number; y: number; color: string }) {
    if (!this.isBrowser) return;

    this.ctx.fillStyle = paddle.color;
    this.ctx.fillRect(paddle.x, paddle.y, this.paddleWidth, this.paddleHeight);
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (!this.isBrowser) return;

    this.keysPressed.add(event.key.toLowerCase());
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent) {
    if (!this.isBrowser) return;

    this.keysPressed.delete(event.key.toLowerCase());
  }
}
