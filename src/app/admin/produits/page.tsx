import { redirect } from 'next/navigation';

export default function AdminProduitsRedirectPage() {
  redirect('/admin?hub=catalogue');
}
