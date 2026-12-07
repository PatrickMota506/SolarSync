/**
 * Adaptador de Hardware (Preparado para Implementação Futura)
 *
 * No momento o projeto opera apenas em software no servidor de monitoramento.
 * Quando o hardware (ESP32 / Arduino / Relés) for integrado no futuro,
 * basta implementar os métodos abaixo (via HTTP, MQTT ou Porta Serial)
 * sem precisar alterar o motor de energia nem a interface visual.
 */

class HardwareAdapter {
  constructor() {
    this.mode = 'software-only';
    this.lastCommand = null;
  }

  async notifyApplianceState(appliance) {
    this.lastCommand = {
      applianceId: appliance.id,
      nome: appliance.nome,
      ligado: Boolean(appliance.ligado),
      timestamp: new Date().toISOString()
    };
    return { ok: true, mode: this.mode };
  }

  getStatus() {
    return {
      connected: false,
      mode: this.mode,
      lastCommand: this.lastCommand
    };
  }
}

module.exports = new HardwareAdapter();
