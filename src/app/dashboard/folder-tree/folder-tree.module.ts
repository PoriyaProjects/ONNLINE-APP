import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { FolderTreeComponent } from './folder-tree.component';

@NgModule({
  declarations: [FolderTreeComponent],
  imports: [CommonModule, MatIconModule],
  exports: [FolderTreeComponent],
})
export class FolderTreeModule {}
