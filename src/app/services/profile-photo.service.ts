import { Injectable } from '@angular/core';
import { Camera, EncodingType } from '@capacitor/camera';

/** Velikost strany čtvercové profilové fotky v pixelech. */
const PHOTO_SIZE = 256;

/**
 * Pořízení profilové fotky přes Capacitor Camera (nativní API zařízení).
 * Fotka se zmenší na malý čtverec, aby se vešla přímo do dokumentu hráče ve Firestore.
 */
@Injectable({ providedIn: 'root' })
export class ProfilePhotoService {
  /** Vyfotí nebo vybere fotku a vrátí ji jako JPEG data URL; null, pokud uživatel volbu zrušil. */
  async take(): Promise<string | null> {
    try {
      const photo = await Camera.takePhoto({
        quality: 80,
        targetWidth: 800,
        targetHeight: 800,
        correctOrientation: true,
        encodingType: EncodingType.JPEG,
      });

      if (!photo.webPath) {
        return null;
      }

      return await this.toSquareJpeg(photo.webPath);
    } catch (error) {
      if (this.isCancel(error)) {
        return null;
      }
      throw error;
    }
  }

  /** Načte obrázek, ořízne ho na střed do čtverce a zmenší. */
  private async toSquareJpeg(path: string): Promise<string> {
    const image = await this.loadImage(path);
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = PHOTO_SIZE;
    canvas.height = PHOTO_SIZE;

    const context = canvas.getContext('2d');
    if (context === null) {
      throw new Error('Fotku nelze zpracovat.');
    }

    context.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      PHOTO_SIZE,
      PHOTO_SIZE,
    );

    return canvas.toDataURL('image/jpeg', 0.8);
  }

  private loadImage(path: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Fotku nelze načíst.'));
      image.src = path;
    });
  }

  private isCancel(error: unknown): boolean {
    const message = error instanceof Error ? error.message : String(error);
    return /cancel/i.test(message);
  }
}
