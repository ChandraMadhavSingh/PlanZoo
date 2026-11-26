import { Module } from '@nestjs/common';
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
import { VendorQueriesModule } from './vendor-queries/vendor-queries.module';

@Module({
  imports: [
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
})
export class AppModule { }
