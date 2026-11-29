import { redirect } from 'next/navigation';

export default function AdminProgressionRedirectPage() {
  redirect('/admin?hub=economie&tab=progression');
}
