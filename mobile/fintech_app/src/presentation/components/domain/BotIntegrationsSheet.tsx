import React, { useEffect, useState } from "react";
import { Linking, Pressable, Share, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Phone,
  PowerOff,
  Send,
  Share2,
  Unlink,
} from "lucide-react-native";
import { getErrorMessage } from "../../../core/errors/AppError";
import { haptics } from "../../../core/haptics/haptics";
import type { CodigoVinculoTelegram, Usuario } from "../../../domain/entities";
import {
  QUERY_KEYS,
  consentimentoAtivo,
  useAtualizarUsuarioMutation,
  useConsentimentos,
  useDesvincularTelegramMutation,
  useGerarCodigoTelegramMutation,
  useRegistrarConsentimentoMutation,
} from "../../hooks/useFinanceData";
import { useTheme } from "../../providers/ThemeProvider";
import { useToast } from "../../providers/ToastProvider";
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  InputText,
  SegmentedControl,
} from "../ui";

const VERSAO_POLITICA = "1.0";
const POLL_INTERVAL_MS = 3000;

type BotChannelTab = "telegram" | "whatsapp";

export interface BotIntegrationsSheetProps {
  visible: boolean;
  onClose: () => void;
  usuario?: Usuario | null;
  initialTab?: BotChannelTab;
}

export function BotIntegrationsSheet({
  visible,
  onClose,
  usuario,
  initialTab = "telegram",
}: BotIntegrationsSheetProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const queryClient = useQueryClient();

  const { data: consentimentos = [] } = useConsentimentos();
  const gerarCodigoTelegram = useGerarCodigoTelegramMutation();
  const desvincularTelegram = useDesvincularTelegramMutation();
  const registrarConsentimento = useRegistrarConsentimentoMutation();
  const atualizarUsuario = useAtualizarUsuarioMutation();

  const [channel, setChannel] = useState<BotChannelTab>(initialTab);
  const [aceiteTelegram, setAceiteTelegram] = useState(false);
  const [aceiteWhatsapp, setAceiteWhatsapp] = useState(false);
  const [vinculo, setVinculo] = useState<CodigoVinculoTelegram | null>(null);
  const [editandoTelefone, setEditandoTelefone] = useState(false);
  const [telefoneInput, setTelefoneInput] = useState("");

  const telegramVinculado = Boolean(usuario?.telegramChatId);
  const whatsappAtivo = consentimentoAtivo(consentimentos, "bot_whatsapp");
  const temTelefone = Boolean(usuario?.telefone?.trim());

  useEffect(() => {
    if (visible) {
      setChannel(initialTab);
      setTelefoneInput(usuario?.telefone ?? "");
      setEditandoTelefone(false);
    } else {
      setAceiteTelegram(false);
      setAceiteWhatsapp(false);
      setVinculo(null);
      setEditandoTelefone(false);
    }
  }, [visible, initialTab, usuario?.telefone]);

  // Enquanto aguarda o usuário tocar em Iniciar no Telegram, consulta /usuarios/{id} a cada 3s.
  useEffect(() => {
    if (!visible || !vinculo || telegramVinculado) return undefined;
    const timer = setInterval(() => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.usuario });
    }, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [visible, vinculo, telegramVinculado, queryClient]);

  useEffect(() => {
    if (visible && vinculo && telegramVinculado) {
      haptics.success();
      toast.success(
        "Telegram vinculado!",
        "Agora você pode enviar seus extratos PDF ou fotos direto pelo bot.",
      );
      setVinculo(null);
    }
  }, [visible, vinculo, telegramVinculado, toast]);

  const comandoTelegram = vinculo ? `/vincular ${vinculo.codigo}` : "";

  const handleGerarTelegram = async () => {
    if (!usuario) {
      toast.warning("Sessão não carregada", "Aguarde um instante e tente novamente.");
      return;
    }
    try {
      const dados = await gerarCodigoTelegram.mutateAsync(usuario.id);
      setVinculo(dados);
      haptics.success();
      if (dados.link) {
        const canOpen = await Linking.canOpenURL(dados.link).catch(() => false);
        if (canOpen) {
          await Linking.openURL(dados.link);
        }
      }
    } catch (err) {
      toast.error("Não foi possível gerar o vínculo", getErrorMessage(err));
    }
  };

  const handleAbrirTelegram = async () => {
    if (!vinculo?.link) return;
    try {
      await Linking.openURL(vinculo.link);
    } catch {
      toast.warning(
        "Não foi possível abrir o Telegram",
        "Compartilhe ou digite o comando manualmente no chat do bot.",
      );
    }
  };

  const handleCompartilharComando = async () => {
    if (!comandoTelegram) return;
    try {
      await Share.share({ message: comandoTelegram });
    } catch {
      toast.info("Comando de vínculo", comandoTelegram);
    }
  };

  const handleDesvincularTelegram = async () => {
    try {
      await desvincularTelegram.mutateAsync();
      setVinculo(null);
      setAceiteTelegram(false);
      toast.success("Telegram desvinculado", "Você pode reconectar quando quiser.");
    } catch (err) {
      toast.error("Não foi possível desvincular", getErrorMessage(err));
    }
  };

  const handleSalvarTelefone = async () => {
    if (!usuario) return;
    const limpo = telefoneInput.replace(/\D/g, "");
    if (limpo.length < 10) {
      toast.warning("Telefone inválido", "Informe DDD + número (ex: 11999998888).");
      return;
    }
    try {
      await atualizarUsuario.mutateAsync({
        id: usuario.id,
        input: { telefone: limpo },
      });
      setEditandoTelefone(false);
      toast.success("Telefone atualizado!", "Agora você já pode ativar o bot do WhatsApp.");
    } catch (err) {
      toast.error("Não foi possível salvar o telefone", getErrorMessage(err));
    }
  };

  const handleToggleWhatsapp = async (consentido: boolean) => {
    if (!usuario) return;
    try {
      await registrarConsentimento.mutateAsync({
        usuarioId: usuario.id,
        tipo: "bot_whatsapp",
        versaoPolitica: VERSAO_POLITICA,
        consentido,
      });
      setAceiteWhatsapp(false);
      if (consentido) {
        toast.success(
          "WhatsApp ativado!",
          "Envie seus extratos em PDF ou foto pelo número cadastrado.",
        );
      } else {
        toast.success("WhatsApp desativado");
      }
    } catch (err) {
      toast.error("Não foi possível atualizar o WhatsApp", getErrorMessage(err));
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Telegram e WhatsApp"
      subtitle="Envie extratos PDF ou fotos direto pelo chat com nosso bot"
    >
      <View className="gap-4">
        <SegmentedControl<BotChannelTab>
          options={[
            { value: "telegram", label: telegramVinculado ? "Telegram ✓" : "Telegram" },
            { value: "whatsapp", label: whatsappAtivo ? "WhatsApp ✓" : "WhatsApp" },
          ]}
          value={channel}
          onChange={setChannel}
        />

        {channel === "telegram" ? (
          <View className="gap-4">
            <Card variant={telegramVinculado ? "green" : "muted"} padding="md">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2.5">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-purple">
                    <Send size={17} color={colors.primaryFg} />
                  </View>
                  <View>
                    <Text className="font-bold text-[15px] text-foreground">Bot do Telegram</Text>
                    <Text className="font-sans text-[12px] text-muted-foreground">
                      {telegramVinculado
                        ? `Chat vinculado: ${usuario?.telegramChatId}`
                        : "Envie extratos e receba alertas"}
                    </Text>
                  </View>
                </View>
                <Badge
                  variant={telegramVinculado ? "green" : "neutral"}
                  label={telegramVinculado ? "Conectado" : "Desconectado"}
                />
              </View>
            </Card>

            {telegramVinculado ? (
              <>
                <View className="flex-row items-start gap-2.5 rounded-2xl border border-success/25 bg-surface-green/60 px-4 py-3">
                  <CheckCircle2 size={18} color={colors.success} style={{ marginTop: 1 }} />
                  <Text className="flex-1 font-sans text-[13px] leading-[19px] text-foreground">
                    Sua conta está vinculada ao Telegram. Basta enviar extratos em PDF ou foto
                    diretamente para a conversa com o bot.
                  </Text>
                </View>

                <Button
                  title="Desvincular Telegram"
                  variant="destructive"
                  leftIcon={<Unlink size={16} color={colors.destructive} />}
                  loading={desvincularTelegram.isPending}
                  onPress={handleDesvincularTelegram}
                  fullWidth
                />
              </>
            ) : vinculo ? (
              <View className="gap-3">
                <Text className="font-sans text-[13px] leading-[19px] text-foreground">
                  {vinculo.link
                    ? "Toque em Abrir no Telegram e clique em Iniciar na conversa com o bot, ou envie o comando abaixo:"
                    : "Envie o comando abaixo para o bot no Telegram:"}
                </Text>

                <View className="flex-row items-center gap-2 rounded-2xl border border-border bg-secondary px-3.5 py-3">
                  <Text
                    selectable
                    className="flex-1 font-bold text-[15px] text-foreground"
                    numberOfLines={1}
                  >
                    {comandoTelegram}
                  </Text>
                  <Pressable
                    onPress={handleCompartilharComando}
                    hitSlop={8}
                    className="flex-row items-center gap-1 rounded-xl bg-card px-3 py-1.5"
                  >
                    <Share2 size={14} color={colors.primaryFg} />
                    <Text className="font-semibold text-[12px] text-primary-fg">Copiar/Enviar</Text>
                  </Pressable>
                </View>

                <Text className="font-sans text-[12px] text-muted-foreground">
                  Aguardando confirmação do vínculo… o código expira em 10 minutos.
                </Text>

                {vinculo.link ? (
                  <Button
                    title="Abrir no Telegram"
                    leftIcon={<ExternalLink size={16} color="#FFFFFF" />}
                    onPress={handleAbrirTelegram}
                    fullWidth
                  />
                ) : null}

                <Button
                  title="Gerar novo código"
                  variant="outline"
                  loading={gerarCodigoTelegram.isPending}
                  onPress={handleGerarTelegram}
                  fullWidth
                />
              </View>
            ) : (
              <View className="gap-4">
                <Text className="font-sans text-[13px] leading-[19px] text-muted-foreground">
                  Ao vincular, geramos um código exclusivo de uso único para conectar sua conta ao
                  bot do FinSight no Telegram com segurança.
                </Text>

                <Checkbox
                  checked={aceiteTelegram}
                  onChange={setAceiteTelegram}
                  label="Autorizo o FinSight a receber meus extratos e a me enviar mensagens pelo Telegram. Posso revogar a qualquer momento desvinculando por aqui."
                />

                <Button
                  title="Vincular Telegram"
                  leftIcon={<Send size={16} color="#FFFFFF" />}
                  disabled={!aceiteTelegram || !usuario}
                  loading={gerarCodigoTelegram.isPending}
                  onPress={handleGerarTelegram}
                  fullWidth
                />
              </View>
            )}
          </View>
        ) : (
          <View className="gap-4">
            <Card variant={whatsappAtivo ? "green" : "muted"} padding="md">
              <View className="flex-row items-center justify-between">
                <View className="flex-row items-center gap-2.5">
                  <View className="h-9 w-9 items-center justify-center rounded-xl bg-surface-green">
                    <MessageCircle size={17} color={colors.success} />
                  </View>
                  <View>
                    <Text className="font-bold text-[15px] text-foreground">Bot do WhatsApp</Text>
                    <Text className="font-sans text-[12px] text-muted-foreground">
                      {temTelefone ? `Número: ${usuario?.telefone}` : "Telefone não cadastrado"}
                    </Text>
                  </View>
                </View>
                <Badge
                  variant={whatsappAtivo ? "green" : "neutral"}
                  label={whatsappAtivo ? "Ativo" : "Inativo"}
                />
              </View>
            </Card>

            {editandoTelefone || !temTelefone ? (
              <View className="gap-3">
                <InputText
                  label="Telefone do WhatsApp (com DDD)"
                  placeholder="Ex: 11999998888"
                  value={telefoneInput}
                  onChangeText={(t) => setTelefoneInput(t.replace(/[^\d+\-() ]/g, ""))}
                  keyboardType="phone-pad"
                  maxLength={18}
                  leftIcon={<Phone size={16} color={colors.mutedForeground} />}
                  helperText="O bot identifica sua conta por esse número, então use o mesmo do seu WhatsApp."
                />
                <View className="flex-row gap-2.5">
                  {temTelefone ? (
                    <Button
                      title="Cancelar"
                      variant="outline"
                      size="md"
                      onPress={() => {
                        setTelefoneInput(usuario?.telefone ?? "");
                        setEditandoTelefone(false);
                      }}
                      className="flex-1"
                    />
                  ) : null}
                  <Button
                    title="Salvar telefone"
                    size="md"
                    loading={atualizarUsuario.isPending}
                    onPress={handleSalvarTelefone}
                    className="flex-1"
                  />
                </View>
              </View>
            ) : (
              <View className="gap-4">
                <View className="flex-row items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
                  <View className="flex-1">
                    <Text className="font-medium text-[12px] text-muted-foreground">
                      Número reconhecido pelo bot
                    </Text>
                    <Text className="mt-0.5 font-bold text-[15px] text-foreground">
                      {usuario?.telefone}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => {
                      haptics.light();
                      setEditandoTelefone(true);
                    }}
                    hitSlop={8}
                    className="rounded-xl bg-surface-purple px-3 py-1.5"
                  >
                    <Text className="font-semibold text-[12px] text-primary-fg">Alterar</Text>
                  </Pressable>
                </View>

                {whatsappAtivo ? (
                  <>
                    <View className="flex-row items-start gap-2.5 rounded-2xl border border-success/25 bg-surface-green/60 px-4 py-3">
                      <CheckCircle2 size={18} color={colors.success} style={{ marginTop: 1 }} />
                      <Text className="flex-1 font-sans text-[13px] leading-[19px] text-foreground">
                        Bot ativo! Envie extratos em PDF ou foto pelo WhatsApp usando o número
                        acima.
                      </Text>
                    </View>
                    <Button
                      title="Desativar WhatsApp"
                      variant="destructive"
                      leftIcon={<PowerOff size={16} color={colors.destructive} />}
                      loading={registrarConsentimento.isPending}
                      onPress={() => handleToggleWhatsapp(false)}
                      fullWidth
                    />
                  </>
                ) : (
                  <>
                    <Checkbox
                      checked={aceiteWhatsapp}
                      onChange={setAceiteWhatsapp}
                      label="Autorizo o FinSight a receber meus extratos e a me enviar mensagens pelo WhatsApp. Posso desativar a qualquer momento por aqui."
                    />
                    <Button
                      title="Ativar WhatsApp"
                      variant="success"
                      leftIcon={<MessageCircle size={16} color="#FFFFFF" />}
                      disabled={!aceiteWhatsapp || !usuario}
                      loading={registrarConsentimento.isPending}
                      onPress={() => handleToggleWhatsapp(true)}
                      fullWidth
                    />
                  </>
                )}
              </View>
            )}
          </View>
        )}
      </View>
    </BottomSheet>
  );
}
