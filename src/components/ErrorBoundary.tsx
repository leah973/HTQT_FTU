import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let displayMsg = 'Đã xảy ra lỗi không mong muốn khi hiển thị hoặc đồng bộ dữ liệu.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('quota exceeded')) {
        displayMsg = 'Đã vượt hạn mức sử dụng miễn phí hôm nay của Firestore. Hạn mức sẽ đặt lại vào ngày mai.';
      } else if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        displayMsg = 'Bạn chưa đủ quyền thực hiện thao tác này trên cơ sở dữ liệu.';
      }
    } catch {
      // keep default Vietnamese message
    }
    return { hasError: true, message: displayMsg };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl border border-[#E6E2E2] bg-white p-6 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-[#111827]">Không thể tải ứng dụng</h2>
            <p className="mt-2 text-[13.5px] text-[#475569]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 rounded-lg bg-[#B81D24] px-4 py-2 text-[13.5px] font-medium text-white hover:bg-[#96151B] cursor-pointer"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
