import { Component, ElementRef, OnDestroy, effect, input, output, signal, viewChild } from '@angular/core';

const VIEW = 280; // latura zonei de decupare afisate
const OUTPUT = 400; // latura imaginii trimise la server

/**
 * Decupare patrata a pozei de profil: zoom cu slider, mutare prin tragere, "Apply & Save" produce un fisier JPEG.
 * Fisierul ales vine prin `file`; rezultatul iese prin `cropped`.
 */
@Component({
  selector: 'app-picture-cropper',
  templateUrl: './picture-cropper.html',
})
export class PictureCropper implements OnDestroy {
  readonly file = input.required<File>();
  readonly cropped = output<File>();
  readonly cancelled = output<void>();

  protected readonly view = VIEW;
  protected readonly zoom = signal(1);
  protected readonly ready = signal(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private image: HTMLImageElement | null = null;
  private objectUrl: string | null = null;
  private offsetX = 0;
  private offsetY = 0;
  private drag: { x: number; y: number } | null = null;

  constructor() {
    effect(() => {
      const file = this.file();
      this.release();
      this.ready.set(false);
      this.zoom.set(1);
      this.offsetX = 0;
      this.offsetY = 0;

      const url = URL.createObjectURL(file);
      this.objectUrl = url;
      const img = new Image();
      img.onload = () => {
        this.image = img;
        this.ready.set(true);
        this.draw();
      };
      img.src = url;
    });
  }

  ngOnDestroy(): void {
    this.release();
  }

  protected setZoom(value: string): void {
    this.zoom.set(Number(value));
    this.draw();
  }

  protected down(event: PointerEvent): void {
    this.drag = { x: event.clientX, y: event.clientY };
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected move(event: PointerEvent): void {
    if (!this.drag) return;
    this.offsetX += event.clientX - this.drag.x;
    this.offsetY += event.clientY - this.drag.y;
    this.drag = { x: event.clientX, y: event.clientY };
    this.draw();
  }

  protected up(): void {
    this.drag = null;
  }

  protected apply(): void {
    const img = this.image;
    if (!img) return;

    const out = document.createElement('canvas');
    out.width = OUTPUT;
    out.height = OUTPUT;
    this.paint(out.getContext('2d')!, img, OUTPUT / VIEW);
    out.toBlob(
      blob => {
        if (blob) this.cropped.emit(new File([blob], 'profile.jpg', { type: 'image/jpeg' }));
      },
      'image/jpeg',
      0.9,
    );
  }

  private draw(): void {
    const img = this.image;
    if (!img) return;
    this.paint(this.canvas().nativeElement.getContext('2d')!, img, 1);
  }

  /** Deseneaza imaginea acoperind patratul; `factor` scaleaza zona de afisare la zona de iesire. */
  private paint(ctx: CanvasRenderingContext2D, img: HTMLImageElement, factor: number): void {
    const base = Math.max(VIEW / img.naturalWidth, VIEW / img.naturalHeight);
    const scale = base * this.zoom();
    const width = img.naturalWidth * scale;
    const height = img.naturalHeight * scale;

    // Imaginea nu poate lasa goluri in patrat
    const maxX = (width - VIEW) / 2;
    const maxY = (height - VIEW) / 2;
    this.offsetX = Math.max(-maxX, Math.min(maxX, this.offsetX));
    this.offsetY = Math.max(-maxY, Math.min(maxY, this.offsetY));

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, VIEW * factor, VIEW * factor);
    ctx.drawImage(
      img,
      ((VIEW - width) / 2 + this.offsetX) * factor,
      ((VIEW - height) / 2 + this.offsetY) * factor,
      width * factor,
      height * factor,
    );
  }

  private release(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
    this.image = null;
  }
}
