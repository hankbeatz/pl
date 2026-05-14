'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';

interface LoginForm {
  email: string;
  password: string;
}

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>();

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const result = await authApi.login(data.email, data.password);
      setAuth(result.user, result.access_token);
      router.push('/dashboard');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-900 via-green-800 to-green-700 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white rounded-2xl shadow-lg mb-4">
            <span className="text-3xl">🍗</span>
          </div>
          <h1 className="text-2xl font-bold text-white">P&L Management</h1>
          <p className="text-green-200 text-sm mt-1">Popeyes Korea Operations</p>
        </div>

        {/* Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">로그인</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="label">이메일</label>
              <input
                type="email"
                className="input"
                placeholder="your@email.com"
                {...register('email', { required: '이메일을 입력하세요' })}
              />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="label">비밀번호</label>
              <input
                type="password"
                className="input"
                placeholder="••••••••"
                {...register('password', { required: '비밀번호를 입력하세요' })}
              />
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">{errors.password.message}</p>
              )}
            </div>

            <button type="submit" className="btn-primary w-full mt-6" disabled={loading}>
              {loading ? (
                <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
              ) : '로그인'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t text-xs text-gray-400 space-y-1">
            <p className="font-medium text-gray-500 mb-2">테스트 계정:</p>
            <p>admin@popeyes.kr / admin123</p>
            <p>head@popeyes.kr / head123</p>
            <p>oc1@popeyes.kr / oc123</p>
            <p>store1@popeyes.kr / store123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
