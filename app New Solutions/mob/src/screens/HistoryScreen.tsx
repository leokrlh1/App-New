
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { AppCard } from '../components/AppCard';
import { AppButton } from '../components/AppButton';
import { ScreenHeader } from '../components/ScreenHeader';
import { colors } from '../theme/colors';
import type { EmployeeMonthSheetResponse, EmployeeSession, MonthSheetRow } from '../types/api';

function getMonthValue(baseDate: Date) {
  return `${baseDate.getFullYear()}-${String(baseDate.getMonth() + 1).padStart(2, '0')}`;
}

function getMonthLabel(baseDate: Date) {
  return baseDate.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
}

function minutesToLabel(totalMinutes: number) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.abs(totalMinutes % 60);
  return `${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPdfHtml(session: EmployeeSession, monthLabel: string, rows: MonthSheetRow[], summary: EmployeeMonthSheetResponse['summary']) {
  const emittedAt = new Date().toLocaleString('pt-BR');
  const rowHtml = rows
    .map((item) => {
      const rowClass = item.absent ? 'absent' : '';
      const entryCell = item.absent ? '<span class="absence-badge">FALTA</span>' : escapeHtml(item.entry);
      return `
        <tr class="${rowClass}">
          <td>${escapeHtml(item.dateLabel)}</td>
          <td>${escapeHtml(item.weekdayLabel)}</td>
          <td>${entryCell}</td>
          <td>${escapeHtml(item.breakStart)}</td>
          <td>${escapeHtml(item.breakEnd)}</td>
          <td>${escapeHtml(item.exit)}</td>
          <td>${escapeHtml(minutesToLabel(item.workedMinutes))}</td>
          <td>${escapeHtml(minutesToLabel(item.extraMinutes))}</td>
        </tr>
      `;
    })
    .join('');

  return `
  <html>
    <head>
      <meta charset="utf-8" />
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: Arial, Helvetica, sans-serif;
          padding: 26px;
          color: #0f172a;
          background: #eff6ff;
        }
        .sheet {
          border: 2px solid #22d3ee;
          border-radius: 18px;
          overflow: hidden;
          background: #ffffff;
        }
        .hero {
          background: linear-gradient(135deg, #020617 0%, #082f49 100%);
          color: #e0f2fe;
          padding: 26px 28px 18px;
          border-bottom: 2px solid #22d3ee;
        }
        .eyebrow {
          font-size: 11px;
          letter-spacing: 2px;
          text-transform: uppercase;
          color: #67e8f9;
          margin-bottom: 10px;
          font-weight: 700;
        }
        .title {
          font-size: 28px;
          font-weight: 800;
          margin: 0 0 8px;
        }
        .subtitle {
          font-size: 13px;
          color: #cbd5e1;
          margin: 0;
        }
        .meta, .summary {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          padding: 18px 22px;
        }
        .summary {
          background: #ecfeff;
          border-top: 1px solid #bae6fd;
          border-bottom: 1px solid #bae6fd;
        }
        .meta-card, .summary-card {
          border: 1px solid #bae6fd;
          border-radius: 14px;
          padding: 12px 14px;
          background: #ffffff;
        }
        .summary-card { background: #f0fdfa; }
        .label {
          color: #64748b;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 1px;
          font-weight: 700;
          margin-bottom: 6px;
        }
        .value {
          font-size: 15px;
          font-weight: 700;
          color: #0f172a;
        }
        .value-big {
          font-size: 22px;
          font-weight: 800;
          color: #083344;
        }
        table {
          width: 100%;
          border-collapse: collapse;
        }
        thead th {
          background: #083344;
          color: #ecfeff;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          padding: 10px 8px;
          text-align: left;
        }
        tbody td {
          border-top: 1px solid #e2e8f0;
          padding: 10px 8px;
          font-size: 12px;
          vertical-align: top;
        }
        tbody tr:nth-child(even) { background: #f8fafc; }
        tbody tr.absent { background: #fff1f2; }
        .absence-badge {
          display: inline-block;
          padding: 4px 8px;
          border-radius: 999px;
          border: 1px solid #fda4af;
          color: #be123c;
          font-weight: 700;
          font-size: 11px;
        }
        .footer {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          padding: 18px 22px 24px;
          border-top: 1px solid #e2e8f0;
          color: #475569;
          font-size: 11px;
        }
      </style>
    </head>
    <body>
      <div class="sheet">
        <div class="hero">
          <div class="eyebrow">New Solutions • Folha mensal</div>
          <h1 class="title">Folha de ponto mensal — ${escapeHtml(monthLabel)}</h1>
          <p class="subtitle">Documento mensal organizado com dias trabalhados, horários registrados e horas extras.</p>
        </div>

        <div class="meta">
          <div class="meta-card"><div class="label">Funcionário</div><div class="value">${escapeHtml(session.employee.name)}</div></div>
          <div class="meta-card"><div class="label">Matrícula</div><div class="value">${escapeHtml(session.employee.employeeCode)}</div></div>
          <div class="meta-card"><div class="label">Cargo</div><div class="value">${escapeHtml(session.employee.role)}</div></div>
        </div>

        <div class="summary">
          <div class="summary-card"><div class="label">Dias trabalhados</div><div class="value-big">${summary.workedDays}</div></div>
          <div class="summary-card"><div class="label">Horas mensais</div><div class="value-big">${escapeHtml(minutesToLabel(summary.monthlyMinutes))}</div></div>
          <div class="summary-card"><div class="label">Horas extras</div><div class="value-big">${escapeHtml(minutesToLabel(summary.extraMinutes))}</div></div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Data</th>
              <th>Dia</th>
              <th>Entrada</th>
              <th>Início intervalo</th>
              <th>Fim intervalo</th>
              <th>Saída</th>
              <th>Horas do dia</th>
              <th>Horas extras</th>
            </tr>
          </thead>
          <tbody>
            ${rowHtml || '<tr><td colspan="8">Nenhum registro encontrado para esta competência.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          <div>Linhas destacadas em vermelho indicam falta registrada no ponto.</div>
          <div>Emitido em ${escapeHtml(emittedAt)}</div>
        </div>
      </div>
    </body>
  </html>`;
}

export function HistoryScreen({
  session,
  services,
}: {
  session: EmployeeSession;
  services: {
    fetchMonthSheet: (token: string, month: string) => Promise<EmployeeMonthSheetResponse>;
  };
}) {
  const [baseDate, setBaseDate] = useState(() => new Date());
  const [sheet, setSheet] = useState<EmployeeMonthSheetResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const month = useMemo(() => getMonthValue(baseDate), [baseDate]);
  const monthLabel = useMemo(() => getMonthLabel(baseDate), [baseDate]);

  const loadSheet = useCallback(async () => {
    try {
      setLoading(true);
      const response = await services.fetchMonthSheet(session.token, month);
      setSheet(response);
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível carregar a folha de ponto.');
    } finally {
      setLoading(false);
    }
  }, [month, services, session.token]);

  useEffect(() => {
    void loadSheet();
  }, [loadSheet]);

  const handleSharePdf = async () => {
    try {
      setDownloadingPdf(true);
      const html = buildPdfHtml(session, monthLabel, sheet?.rows ?? [], sheet?.summary ?? {
        workedDays: 0,
        monthlyMinutes: 0,
        extraMinutes: 0,
        absences: 0,
      });
      const file = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();

      if (!canShare) {
        Alert.alert('Compartilhamento indisponível', 'O dispositivo não suporta compartilhamento de PDF nesta execução.');
        return;
      }

      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Folha de ponto - ${monthLabel}`,
        UTI: 'com.adobe.pdf',
      });
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Não foi possível gerar o PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const goPrevMonth = () => setBaseDate((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1));
  const goNextMonth = () => setBaseDate((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1));

  const rows = sheet?.rows ?? [];
  const summary = sheet?.summary ?? { workedDays: 0, monthlyMinutes: 0, extraMinutes: 0, absences: 0 };

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void loadSheet()} tintColor={colors.primary} />}
    >
      <ScreenHeader
        eyebrow="Folha do colaborador"
        title="Folha de ponto"
        subtitle="Visualização mensal premium com ausências automáticas e exportação em PDF."
      />

      <AppCard>
        <View style={styles.rowBetween}>
          <View style={styles.monthBlock}>
            <Text style={styles.sectionTitle}>{monthLabel}</Text>
            <Text style={styles.metaText}>Navegue entre os meses e baixe a folha oficial em PDF.</Text>
          </View>
          <View style={styles.monthActions}>
            <AppButton label="←" variant="secondary" onPress={goPrevMonth} style={styles.monthNavButton} />
            <AppButton label="→" variant="secondary" onPress={goNextMonth} style={styles.monthNavButton} />
          </View>
        </View>

        <View style={styles.summaryGrid}>
          <SummaryTile icon="calendar-outline" label="Dias trabalhados" value={String(summary.workedDays)} />
          <SummaryTile icon="time-outline" label="Horas mensais" value={minutesToLabel(summary.monthlyMinutes)} />
          <SummaryTile icon="trending-up-outline" label="Horas extras" value={minutesToLabel(summary.extraMinutes)} />
        </View>

        <AppButton label="Baixar PDF" onPress={() => void handleSharePdf()} loading={downloadingPdf} />
      </AppCard>

      {rows.length ? (
        <AppCard>
          <Text style={styles.sectionTitle}>Dias do mês</Text>
          <View style={styles.sheetList}>
            {rows.map((item) => (
              <View key={item.dateKey} style={[styles.dayCard, item.absent && styles.dayCardAbsent]}>
                <View style={styles.rowBetween}>
                  <View style={styles.dayHeader}>
                    <Text style={styles.dayTitle}>{item.dateLabel}</Text>
                    <Text style={styles.dayWeekday}>{item.weekdayLabel}</Text>
                  </View>
                  {item.absent ? (
                    <View style={styles.absenceBadge}>
                      <Text style={styles.absenceBadgeText}>FALTA</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.hoursGrid}>
                  <InfoMini label="Entrada" value={item.entry} />
                  <InfoMini label="Saída" value={item.exit} />
                  <InfoMini label="Horas do dia" value={minutesToLabel(item.workedMinutes)} />
                  <InfoMini label="Extras" value={minutesToLabel(item.extraMinutes)} />
                </View>

                <View style={styles.hoursGrid}>
                  <InfoMini label="Início intervalo" value={item.breakStart} />
                  <InfoMini label="Fim intervalo" value={item.breakEnd} />
                </View>
              </View>
            ))}
          </View>
        </AppCard>
      ) : (
        <AppCard>
          <Text style={styles.metaText}>Nenhuma linha retornada para esta competência.</Text>
        </AppCard>
      )}
    </ScrollView>
  );
}

function SummaryTile({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  return (
    <View style={styles.summaryTile}>
      <Ionicons name={icon} size={18} color={colors.text} />
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

function InfoMini({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoMini}>
      <Text style={styles.infoMiniLabel}>{label}</Text>
      <Text style={styles.infoMiniValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: 18, gap: 14, paddingBottom: 24 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '900', textTransform: 'capitalize' },
  monthBlock: { flex: 1, gap: 4 },
  metaText: { color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  monthActions: { flexDirection: 'row', gap: 8 },
  monthNavButton: { minWidth: 56 },
  summaryGrid: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  summaryTile: {
    flex: 1,
    minWidth: 122,
    borderRadius: 18,
    padding: 14,
    gap: 8,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  summaryLabel: { color: colors.textMuted, fontSize: 12, fontWeight: '700' },
  summaryValue: { color: colors.text, fontSize: 18, fontWeight: '900' },
  sheetList: { gap: 12 },
  dayCard: {
    borderRadius: 18,
    padding: 14,
    gap: 12,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
  },
  dayCardAbsent: {
    borderColor: '#fda4af',
  },
  dayHeader: { flex: 1, gap: 3 },
  dayTitle: { color: colors.text, fontSize: 17, fontWeight: '900' },
  dayWeekday: { color: colors.textMuted, fontSize: 13, textTransform: 'capitalize' },
  absenceBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#fda4af',
    backgroundColor: '#2a0a13',
  },
  absenceBadgeText: { color: '#fecdd3', fontSize: 11, fontWeight: '800' },
  hoursGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  infoMini: {
    flex: 1,
    minWidth: 120,
    borderRadius: 16,
    padding: 12,
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: colors.neonBlueStrong,
    gap: 4,
  },
  infoMiniLabel: { color: colors.textSoft, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  infoMiniValue: { color: colors.text, fontSize: 15, fontWeight: '800' },
});
