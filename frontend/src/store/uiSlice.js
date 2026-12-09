import { createSlice } from '@reduxjs/toolkit';

function getInitialSidebarState() {
  try {
    return localStorage.getItem('sidebar-collapsed') === 'true';
  } catch {
    return false;
  }
}

const uiSlice = createSlice({
  name: 'ui',
  initialState: {
    sidebarCollapsed: getInitialSidebarState(),
  },
  reducers: {
    toggleSidebar(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed(state, action) {
      state.sidebarCollapsed = action.payload;
    },
  },
});

export const { toggleSidebar, setSidebarCollapsed } = uiSlice.actions;
export default uiSlice.reducer;