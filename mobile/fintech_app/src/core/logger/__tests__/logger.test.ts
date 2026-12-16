import {
  buildClientOrigin,
  captureCallOrigin,
  createApiTrace,
  getCurrentScreen,
  getLastPress,
  resetLoggerState,
  setCurrentScreen,
  trackPress,
} from "../logger";

describe("mobile logger e rastreio de origem", () => {
  afterEach(() => {
    resetLoggerState();
  });

  it("registra tela atual, clique recente e monta origem do cliente", () => {
    setCurrentScreen("/(tabs)/transacoes");
    expect(getCurrentScreen()).toBe("/(tabs)/transacoes");

    const press = trackPress("Button", "Salvar lançamento");
    expect(getLastPress()?.label).toBe("Salvar lançamento");

    const origin = buildClientOrigin("/(tabs)/transacoes", press, "ApiRepositories.ts:112 (listarPorUsuario)");
    expect(origin).toBe(
      "mobile:/(tabs)/transacoes | click:Salvar lançamento (Button) | ApiRepositories.ts:112 (listarPorUsuario)",
    );

    const trace = createApiTrace("ApiRepositories.ts:112 (listarPorUsuario)");
    expect(trace.reqId.startsWith("m-")).toBe(true);
    expect(trace.screen).toBe("/(tabs)/transacoes");
    expect(trace.press?.component).toBe("Button");
  });

  it("extrai origem tanto de stack de codigo fonte quanto de stack Hermes", () => {
    const devStack = [
      "Error",
      "    at captureCallOrigin (C:\\app\\src\\core\\logger\\logger.ts:120:10)",
      "    at attachTrace (C:\\app\\src\\data\\http\\httpClient.ts:95:14)",
      "    at listarPorUsuario (C:\\app\\src\\data\\repositories\\api\\ApiRepositories.ts:112:22)",
      "    at useContas (C:\\app\\src\\presentation\\hooks\\useFinanceData.ts:84:18)",
    ].join("\n");

    expect(captureCallOrigin(devStack)).toBe(
      "ApiRepositories.ts:112 (listarPorUsuario) <- useFinanceData.ts:84 (useContas)",
    );

    const hermesStack = [
      "Error",
      "    at captureCallOrigin (http://10.0.2.2:8081/index.bundle:500:10)",
      "    at listarPorUsuario (http://10.0.2.2:8081/index.bundle:12345:22)",
      "    at useContas (http://10.0.2.2:8081/index.bundle:14000:14)",
    ].join("\n");

    expect(captureCallOrigin(hermesStack)).toBe("listarPorUsuario <- useContas");
  });
});
