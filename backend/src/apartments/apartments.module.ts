import { Module } from '@nestjs/common';
import { StorageModule } from '../storage/storage.module';
import { ApartmentImagesService } from './apartment-images.service';
import { ApartmentsController } from './apartments.controller';
import { ApartmentsService } from './apartments.service';

@Module({
  imports: [StorageModule],
  controllers: [ApartmentsController],
  providers: [ApartmentsService, ApartmentImagesService],
})
export class ApartmentsModule {}
