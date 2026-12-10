'use client';

import React from 'react';
import { CustomerLayout } from '@/src/presentation/layouts';
import { HeroBookshelf, NewBooksSection, RecommendedBooksSection } from '@/src/presentation/components/customer/home';

export const CustomerHomePage: React.FC = () => (
  <CustomerLayout>
    <div className="space-y-14 md:space-y-16 pb-12">
      <HeroBookshelf />
      <RecommendedBooksSection />
      <NewBooksSection />
    </div>
  </CustomerLayout>
);
