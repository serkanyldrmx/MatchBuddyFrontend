import React, { useCallback, useEffect, useState } from "react";
import {
  App,
  Button,
  Card,
  Modal,
  Select,
  Skeleton,
  Space,
  Table,
  Tooltip,
} from "antd";
import { ArrowLeftOutlined, FlagOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";
import { footballApi } from "../../api/football";
import { apiErrorMessage } from "../../utils/format";
import { trFilter } from "../../utils/districts";
import "./MyClubCard.css";

// Kulüp renkleri (logo yerine): kaynakta renk yoksa nötr
const ClubDot = ({ club }) => (
  <span
    className="mb-club-dot"
    style={{
      background: club?.colour1 || "var(--mb-primary)",
      borderColor: club?.colour2 || "rgba(255,255,255,0.4)",
    }}
  />
);

// Kulüp logosu (TheSportsDB). Yüklenemezse renk noktasına düşer.
const ClubLogo = ({ badge, club, size = 20 }) => {
  const [failed, setFailed] = useState(false);
  const url = badge ?? club?.badge;
  if (!url || failed) return <ClubDot club={club} />;
  return (
    <img
      className="mb-club-logo"
      src={`${url}/${size > 32 ? "small" : "tiny"}`}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
};

const ResultChip = ({ result, t }) =>
  result ? (
    <Tooltip title={t(`football:resultLong.${result}`)}>
      <span className={`mb-club-res is-${result}`}>
        {t(`football:result.${result}`)}
      </span>
    </Tooltip>
  ) : null;

/** Kulüp özeti: başlık (sıra, puan, form), sıradaki maçlar ve son maçlar. Hem kartta hem puan durumunda kullanılır. */
function ClubSummary({ data, t }) {
  const { club, standing, last = [], next = [] } = data;
  const fmt = (d) => dayjs(d).format("D MMM ddd, HH:mm");
  const opponent = (m) => (m.isHome ? m.awayName : m.homeName);
  const opponentBadge = (m) => (m.isHome ? m.awayBadge : m.homeBadge);
  return (
    <>
      <div className="mb-club-head">
        <ClubLogo club={club} size={44} />
        <div className="mb-club-head__name">
          <strong>{club.name}</strong>
          {standing && (
            <span>
              {t("football:rank", { rank: standing.rank })} ·{" "}
              {t("football:points", { count: standing.points })} ·{" "}
              {t("football:played", { count: standing.played })}
            </span>
          )}
        </div>
        {standing?.form?.length > 0 && (
          <div className="mb-club-form">
            {standing.form.map((r, i) => (
              <ResultChip key={i} result={r} t={t} />
            ))}
          </div>
        )}
      </div>

      {!data.ready ? (
        <p className="mb-club-muted">{t("football:loading")}</p>
      ) : (
        <>
          <h5 className="mb-club-sub">{t("football:next")}</h5>
          {next.length === 0 ? (
            <p className="mb-club-muted">{t("football:noNext")}</p>
          ) : (
            <div className="mb-club-next">
              <ClubLogo badge={opponentBadge(next[0])} size={36} />
              <div className="mb-club-next__vs">
                {next[0].isLive && (
                  <span className="mb-club-live">{t("football:live")}</span>
                )}
                <strong>{opponent(next[0])}</strong>
                <span>
                  {t(next[0].isHome ? "football:home" : "football:away")} ·{" "}
                  {t("football:round", { round: next[0].round })}
                </span>
              </div>
              <div className="mb-club-next__when">{fmt(next[0].kickoff)}</div>
            </div>
          )}
          {next.length > 1 && (
            <ul className="mb-club-list is-compact">
              {next.slice(1).map((m) => (
                <li key={m.id}>
                  <span className="mb-club-list__date">{fmt(m.kickoff)}</span>
                  <span className="mb-club-list__teams">
                    <ClubLogo badge={opponentBadge(m)} size={16} />{" "}
                    {opponent(m)}{" "}
                    <em>({t(m.isHome ? "football:home" : "football:away")})</em>
                  </span>
                </li>
              ))}
            </ul>
          )}

          <h5 className="mb-club-sub">{t("football:last")}</h5>
          {last.length === 0 ? (
            <p className="mb-club-muted">{t("football:noLast")}</p>
          ) : (
            <ul className="mb-club-list">
              {last.map((m) => (
                <li key={m.id}>
                  <span className="mb-club-list__date">
                    {dayjs(m.kickoff).format("D MMM")}
                  </span>
                  {/* Rakip odaklı: logo + ad (iç saha / deplasman), skor bizim gözümüzden */}
                  <span className="mb-club-list__teams">
                    <ClubLogo
                      badge={m.isHome ? m.awayBadge : m.homeBadge}
                      size={16}
                    />
                    <span className="mb-club-list__opp">
                      {m.isHome ? m.awayName : m.homeName}
                      <small>
                        {m.isHome ? t("football:homeShort") : t("football:awayShort")}
                      </small>
                    </span>
                    <b>
                      {m.isHome ? m.homeScore : m.awayScore} -{" "}
                      {m.isHome ? m.awayScore : m.homeScore}
                    </b>
                  </span>
                  <ResultChip result={m.result} t={t} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

/**
 * Ana sayfa: oyuncunun tuttuğu gerçek takım (Süper Lig). Son maçlar, sıradaki maçlar ve puan durumu.
 * Veri ücretsiz kaynaktan (TheSportsDB) sunucuda eşitlenir — docs/football-api.md
 */
export default function MyClubCard() {
  const { t } = useTranslation();
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [clubs, setClubs] = useState(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [tableOpen, setTableOpen] = useState(false);
  // Puan durumunda tıklanan kulüp: { id, data } (data yüklenirken null)
  const [viewing, setViewing] = useState(null);

  const openClub = (id) => {
    setViewing({ id, data: null });
    footballApi
      .club(id)
      .then((d) => setViewing((v) => (v?.id === id ? { id, data: d } : v)))
      .catch((e) => {
        message.error(apiErrorMessage(e));
        setViewing(null);
      });
  };

  const closeTable = () => {
    setTableOpen(false);
    setViewing(null);
  };

  const load = useCallback(() => {
    footballApi
      .myClub()
      .then(setData)
      .catch(() => setData({ error: true }));
  }, []);

  useEffect(() => load(), [load]);

  const needsPicker = picking || (data && !data.error && !data.club);
  useEffect(() => {
    if (needsPicker && clubs === null) {
      footballApi
        .clubs()
        .then((r) => setClubs(r?.clubs || []))
        .catch(() => setClubs([]));
    }
  }, [needsPicker, clubs]);

  const save = async (clubId) => {
    setSaving(true);
    try {
      const res = await footballApi.setMyClub(clubId);
      setData(res);
      setPicking(false);
      message.success(t(clubId ? "football:saved" : "football:removed"));
    } catch (e) {
      message.error(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (data?.error) return null;

  const title = (
    <span>
      <FlagOutlined style={{ color: "var(--mb-primary)", marginRight: 8 }} />
      {t("football:title")}
    </span>
  );

  if (!data) {
    return (
      <Card title={title}>
        <Skeleton active paragraph={{ rows: 3 }} />
      </Card>
    );
  }

  const picker = (
    <div className="mb-club-pick">
      <p>{t("football:pickText")}</p>
      <Select
        showSearch
        style={{ width: "100%" }}
        placeholder={t("football:pickPlaceholder")}
        loading={clubs === null}
        disabled={saving}
        value={data.club?.id}
        filterOption={trFilter}
        options={(clubs || []).map((c) => ({
          value: c.id,
          label: c.name,
          club: c,
        }))}
        optionRender={(o) => (
          <span className="mb-club-opt">
            <ClubLogo club={o.data.club} size={20} /> {o.data.label}
          </span>
        )}
        onChange={save}
        notFoundContent={
          clubs && clubs.length === 0 ? t("football:loading") : undefined
        }
      />
      {picking && (
        <Space style={{ marginTop: 10 }}>
          <Button size="small" onClick={() => setPicking(false)}>
            {t("football:cancel")}
          </Button>
          {data.club && (
            <Button
              size="small"
              danger
              type="text"
              loading={saving}
              onClick={() => save(null)}
            >
              {t("football:remove")}
            </Button>
          )}
        </Space>
      )}
    </div>
  );

  if (!data.club || picking) {
    return <Card title={title}>{picker}</Card>;
  }

  const { club, table = [] } = data;

  return (
    <Card
      title={title}
      className="mb-club"
      extra={
        <Button type="link" onClick={() => setPicking(true)}>
          {t("football:change")}
        </Button>
      }
    >
      <ClubSummary data={data} t={t} />

      {data.ready && (
        <div className="mb-club-foot">
          <Button
            size="small"
            onClick={() => setTableOpen(true)}
            disabled={table.length === 0}
          >
            {t("football:table")}
          </Button>
          {data.updatedAt && (
            <span>
              {t("football:source", {
                time: dayjs(data.updatedAt).format("HH:mm"),
              })}
            </span>
          )}
        </div>
      )}

      <Modal
        open={tableOpen}
        onCancel={closeTable}
        footer={null}
        title={
          viewing ? (
            <Button
              type="link"
              icon={<ArrowLeftOutlined />}
              style={{ padding: 0 }}
              onClick={() => setViewing(null)}
            >
              {t("football:backToTable")}
            </Button>
          ) : (
            t("football:tableTitle", { season: data.season || "" })
          )
        }
        width={640}
      >
        {viewing ? (
          viewing.data ? (
            <div className="mb-club-detail">
              <ClubSummary data={viewing.data} t={t} />
              {viewing.id !== club.id && (
                <Button
                  style={{ marginTop: 16 }}
                  loading={saving}
                  onClick={async () => {
                    await save(viewing.id);
                    closeTable();
                  }}
                >
                  {t("football:makeMine", { name: viewing.data.club?.name })}
                </Button>
              )}
            </div>
          ) : (
            <Skeleton active paragraph={{ rows: 6 }} />
          )
        ) : (
          <>
            <Table
              size="small"
              rowKey="clubId"
              pagination={false}
              dataSource={table}
              rowClassName={(r) =>
                `mb-club-row${r.clubId === club.id ? " mb-club-row-me" : ""}`
              }
              onRow={(r) => ({ onClick: () => openClub(r.clubId) })}
              scroll={{ x: true }}
              columns={[
                { title: t("football:col.rank"), dataIndex: "rank", width: 40 },
                {
                  title: t("football:col.club"),
                  dataIndex: "name",
                  render: (v, row) => (
                    <span className="mb-club-opt">
                      <ClubLogo badge={row.badge} size={20} /> {v}
                    </span>
                  ),
                },
                {
                  title: t("football:col.played"),
                  dataIndex: "played",
                  align: "center",
                },
                {
                  title: t("football:col.win"),
                  dataIndex: "win",
                  align: "center",
                },
                {
                  title: t("football:col.draw"),
                  dataIndex: "draw",
                  align: "center",
                },
                {
                  title: t("football:col.loss"),
                  dataIndex: "loss",
                  align: "center",
                },
                {
                  title: t("football:col.gd"),
                  dataIndex: "goalDifference",
                  align: "center",
                },
                {
                  title: t("football:col.points"),
                  dataIndex: "points",
                  align: "center",
                  render: (v) => <strong>{v}</strong>,
                },
              ]}
            />
            <p className="mb-club-muted" style={{ marginTop: 12 }}>
              {t("football:tableHint")} {t("football:tableNote")}
            </p>
          </>
        )}
      </Modal>
    </Card>
  );
}
