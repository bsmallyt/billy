import { Component, HostListener, OnInit } from '@angular/core';
import { PongComponent } from './pong/pong.component';

@Component({
  selector: 'app-root',
  imports: [
    PongComponent
  ],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
  standalone: true
})
export class AppComponent implements OnInit {
  pongWidth = 800;
  pongHeight = 600;

  ngOnInit() {
    if (typeof window !== 'undefined') {
      this.setCanvasSize();
    }
  }

  @HostListener('window:resize')
  onResize() {
    if (typeof window !== 'undefined') {
      this.setCanvasSize();
    }
  }

  private setCanvasSize() {
    this.pongWidth = window.innerWidth * 0.8;
    this.pongHeight = window.innerHeight * 0.8;
  }
}
