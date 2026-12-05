import { Provider } from 'react-redux';
import { AppRoutes } from './routes/AppRoutes';
import { AppErrorBoundary } from './components/common/AppErrorBoundary';
import { GlobalStateProvider } from './context/GlobalStateContext';
import { reduxStore } from './store/redux/store';

export function App() {
  return (
    <AppErrorBoundary>
      <Provider store={reduxStore}>
        <GlobalStateProvider>
          <AppRoutes />
        </GlobalStateProvider>
      </Provider>
    </AppErrorBoundary>
  );
}

export default App;
