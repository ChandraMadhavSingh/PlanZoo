import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { CategoriesModule } from './categories/categories.module';
import { VendorsModule } from './vendors/vendors.module';
import { EventsModule } from './events/events.module';
import { PaymentsModule } from './payments/payments.module';
import { ReviewsModule } from './reviews/reviews.module';
import { ChatModule } from './chat/chat.module';
import { NotificationsModule } from './notifications/notifications.module';
import { UsersModule } from './users/users.module';
import { LocationsModule } from './locations/locations.module';
import { ContentModule } from './content/content.module';
import { SubscriptionPlansModule } from './subscription-plans/subscription-plans.module';
import { HealthController } from './health.controller';
import { VendorQueriesModule } from './vendor-queries/vendor-queries.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 120 }]),
    DatabaseModule,
    AuthModule,
    CategoriesModule,
    VendorsModule,
    EventsModule,
    PaymentsModule,
    ReviewsModule,
    ChatModule,
    NotificationsModule,
    UsersModule,
    LocationsModule,
    ContentModule,
    SubscriptionPlansModule,
    VendorQueriesModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule { }
