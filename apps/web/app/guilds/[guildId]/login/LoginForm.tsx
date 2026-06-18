'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import styles from './page.module.css';

type Props = {
  guildId: string;
};

export default function LoginForm({ guildId }: Props) {
  const router = useRouter();

  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
    const res = await fetch(`/api/guilds/${guildId}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      cache: 'no-store',
      body: JSON.stringify({ password }),
    });

      const data = await res.json();

      if (!res.ok) {
        setErrorMessage(data.message ?? '로그인에 실패했습니다.');
        return;
      }

      router.push(`/guilds/${guildId}`);
      router.refresh();
    } catch {
      setErrorMessage('로그인 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <label>
        비밀번호
        <input
          type="password"
          value={password}
          autoFocus
          onChange={event => setPassword(event.target.value)}
          placeholder="관리 비밀번호"
        />
      </label>

      {errorMessage && <p className={styles.error}>{errorMessage}</p>}

      <button type="submit" disabled={isSubmitting || !password}>
        {isSubmitting ? '확인 중...' : '입장하기'}
      </button>
    </form>
  );
}