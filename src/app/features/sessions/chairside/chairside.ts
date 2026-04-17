import { ChangeDetectionStrategy, Component } from '@angular/core';
import { InitiateSession } from '../initiate-session/initiate-session';

@Component({
  selector: 'app-chairside',
  imports: [InitiateSession],
  templateUrl: './chairside.html',
  styleUrl: './chairside.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Chairside {}
