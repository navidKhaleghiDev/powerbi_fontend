import { Table2, Wallet, Users, type LucideIcon } from 'lucide-react';

interface FakeKpi {
  id: string;
  title: string;
  value: number;
  unit: string;
  period: string;
  icon: LucideIcon;
  iconClassName: string;
  iconContainerClassName: string;
}

export function getFakeKpis(): FakeKpi[] {
  return [
    {
      id: '1',
      title: 'سفارش‌ها',
      value: 1240,
      unit: 'سفارش',
      period: 'آبان ۱۴۰۵',
      icon: Table2,
      iconClassName: 'text-icon-secondary',
      iconContainerClassName: 'bg-surface-warning-subtle',
    },
    {
      id: '2',
      title: 'درآمد',
      value: 85000000,
      unit: 'تومان',
      period: 'آبان ۱۴۰۵',
      icon: Wallet,
      iconClassName: 'text-icon-success',
      iconContainerClassName: 'bg-surface-success-subtle',
    },
    {
      id: '3',
      title: 'مشتریان',
      value: 350,
      unit: 'مشتری',
      period: 'آبان ۱۴۰۵',
      icon: Users,
      iconClassName: 'text-icon-info',
      iconContainerClassName: 'bg-surface-info-subtle',
    },
  ];
}
