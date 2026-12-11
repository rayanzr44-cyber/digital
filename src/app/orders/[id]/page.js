import React from 'react';
import OrderChatClient from '@/components/store/OrderChatClient';

export const dynamic = 'force-dynamic';

export default function OrderPage({ params }) {
  return <OrderChatClient orderId={params?.id} />;
}
