import { ChangeDetectionStrategy, Component } from '@angular/core';
import { InitiateSession } from '../initiate-session/initiate-session';

@Component({
  selector: 'app-homeside',
  imports: [InitiateSession],
  templateUrl: './homeside.html',
  styleUrl: './homeside.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Homeside {}
