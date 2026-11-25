import { Module } from '@nestjs/common';
import { VendorQueriesController } from './vendor-queries.controller';
import { VendorQueriesService } from './vendor-queries.service';

@Module({
  controllers: [VendorQueriesController],
  providers: [VendorQueriesService],
  exports: [VendorQueriesService],
})
export class VendorQueriesModule {}
