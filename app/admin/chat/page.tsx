import { redirect } from 'next/navigation';

export default function ChatPage() {
  redirect('/admin?tab=inbox');
}
