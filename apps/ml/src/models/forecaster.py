import numpy as np
import pandas as pd
import datetime

# We wrap Prophet import with try-except to ensure the application starts
# even if native compiler packages are missing or slow to load locally.
try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except ImportError:
    PROPHET_AVAILABLE = False
    print("⚠️ Prophet not installed or unavailable. Using robust statistical fallback engine.")

class ForecastingEngine:
    def __init__(self):
        self.model_version = "1.0.0"

    def forecast_demand(self, history: list, periods: int = 30) -> dict:
        """
        Takes a list of historical data points, where each point is {"date": "YYYY-MM-DD", "value": float}.
        Returns list of forecasted points: {"date": "YYYY-MM-DD", "value": float, "lower": float, "upper": float}
        """
        if not history:
            return {"status": "error", "message": "No historical data provided"}

        # Parse history
        df = pd.DataFrame(history)
        df['date'] = pd.to_datetime(df['date'])
        df = df.sort_values('date')

        # Check if Prophet is available and we have sufficient data points (Prophet recommends > 2 data cycles)
        if PROPHET_AVAILABLE and len(df) >= 10:
            try:
                # Format for Prophet
                prophet_df = df.rename(columns={'date': 'ds', 'value': 'y'})
                m = Prophet(yearly_seasonality=True, daily_seasonality=False)
                m.fit(prophet_df)
                
                future = m.make_future_dataframe(periods=periods)
                forecast = m.predict(future)
                
                # Get only forecasted rows
                forecast_slice = forecast.tail(periods)
                
                predictions = []
                for _, row in forecast_slice.iterrows():
                    predictions.append({
                        "date": row['ds'].strftime('%Y-%m-%d'),
                        "value": float(round(row['yhat'], 2)),
                        "lower": float(round(row['yhat_lower'], 2)),
                        "upper": float(round(row['yhat_upper'], 2))
                    })
                
                return {
                    "status": "success",
                    "engine": "Prophet time-series",
                    "version": self.model_version,
                    "predictions": predictions
                }
            except Exception as e:
                print(f"Prophet execution error: {e}. Falling back...")
                
        # Statistical Fallback: Simple Linear Regression + Seasonality Multipliers
        # Let's fit a simple trend: y = mx + c
        n = len(df)
        x = np.arange(n)
        y = df['value'].values
        
        if n >= 2:
            m_slope, c_intercept = np.polyfit(x, y, 1)
        else:
            m_slope = 0.0
            c_intercept = float(y[0]) if n == 1 else 0.0

        last_date = df['date'].iloc[-1]
        predictions = []
        
        # Calculate standard deviation for confidence intervals
        std_dev = np.std(y) if n > 1 else 10.0
        
        for i in range(1, periods + 1):
            future_idx = n + i - 1
            pred_val = m_slope * future_idx + c_intercept
            
            # Prevent negative forecasts for demand/stock
            pred_val = max(0.0, pred_val)
            
            # Simple seasonality factor (weekly cycles: weekdays vs weekends)
            future_date = last_date + datetime.timedelta(days=i)
            day_of_week = future_date.weekday()
            
            # If weekend, drop demand by 25% for office products
            if day_of_week >= 5:
                pred_val = pred_val * 0.75
                
            predictions.append({
                "date": future_date.strftime('%Y-%m-%d'),
                "value": float(round(pred_val, 2)),
                "lower": float(round(max(0.0, pred_val - 1.96 * std_dev), 2)),
                "upper": float(round(pred_val + 1.96 * std_dev, 2))
            })
            
        return {
            "status": "success",
            "engine": "Statistical Trend-Cycle Fallback",
            "version": self.model_version,
            "predictions": predictions
        }
ForecastingEngineInstance = ForecastingEngine()
