import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import Sidebar from './Sidebar.jsx';
import Header from './Header.jsx';
import { toggleSidebar } from '../store/uiSlice';

function Layout({ children }) {
  const dispatch = useDispatch();
  const sidebarCollapsed = useSelector((state) => state.ui.sidebarCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem('sidebar-collapsed', String(sidebarCollapsed));
    } catch {
      return;
    }
  }, [sidebarCollapsed]);

  return (
    <div className={`app${sidebarCollapsed ? ' app--sidebar-collapsed' : ''}`}>
      <Sidebar />
      <div className="main">
        <Header
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={() => dispatch(toggleSidebar())}
        />
        <div className="content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Layout;