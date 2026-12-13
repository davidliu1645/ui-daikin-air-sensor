import type { DataSource } from './provider'
import { RealDataSource } from './real'

/**
 * 数据源：默认走真实链路（mosquitto WS + 服务器导出的 history.json）。
 * 可用环境变量覆盖：VITE_MQTT_URL / VITE_HISTORY_URL。
 */
export const dataSource: DataSource = new RealDataSource({
  mqttUrl: import.meta.env.VITE_MQTT_URL || 'ws://192.168.24.10:9001/mqtt',
  historyUrl: import.meta.env.VITE_HISTORY_URL || '/history.json',
})
