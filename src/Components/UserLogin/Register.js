import { Button, Form, Input, Row, Col, message, Checkbox, Select, Upload } from "antd";
import { LockOutlined, UserOutlined, MailOutlined, HomeOutlined, NumberOutlined, UploadOutlined, ColumnHeightOutlined, DashboardOutlined } from "@ant-design/icons";
import { useNavigate, Link } from "react-router-dom";
import React, { useEffect, useRef, useState } from "react";
import { footballApi } from '../../api/football';
import { Trans, useTranslation } from "react-i18next";
import AuthShell from "./AuthShell";
import { api } from '../../api/config';
import { usePublicParam } from '../../api/parameters';
import SocialLogin from './SocialLogin';
import useLoginFlow from './useLoginFlow';
import { formErrorMessage } from '../../utils/format';
import ImageCrop from "../../ui/ImageCrop";
import { ACCEPTED_IMAGE_ACCEPT, imageError, prepareImage } from "../../utils/image";
import { phoneDigits, phoneRule, toStoredPhone } from '../../utils/phone';
import { provinceOptions } from '../../utils/provinces';
import { trFilter } from '../../utils/districts';

const optionalInt = (v) => {
  const n = Math.round(parseFloat(String(v ?? '').replace(',', '.')));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

// Sunucu alan adı (playerModel) → form alanı
const FIELD_ALIASES = {
  playerName: 'name',
  playerSurname: 'lastName',
  userName: 'username',
  phoneNumber: 'phone',
  termsVersion: 'acceptTerms',
};

const RegisterForm = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const [fileList, setFileList] = useState([]);
  const rejectedRef = useRef(null); // kırpma öncesi reddedilen dosya
  const { t } = useTranslation();
  const termsVersion = usePublicParam('legal.termsVersion');
  // Şifre kuralları: Şifremi unuttum ekranıyla aynı (sunucu parametreleri; sunucu yine doğrular)
  const minLength = Number(usePublicParam('security.passwordMinLength')) || 6;
  const needLetterDigit = usePublicParam('auth.passwordRequireLetterAndDigit') === true;
  const { finish, termsModal } = useLoginFlow();
  const [submitting, setSubmitting] = useState(false);
  // Tuttuğun takım (isteğe bağlı): Süper Lig kulüpleri; liste gelmezse alan gizlenir
  const [clubs, setClubs] = useState(null);
  useEffect(() => {
    footballApi
      .clubs()
      .then((r) => setClubs(r?.clubs || []))
      .catch(() => setClubs([]));
  }, []);

  const passwordRules = [
    { required: true, message: t('auth:register.passwordRequired') },
    { min: minLength, message: t('auth:forgot.passwordMin', { count: minLength }) },
    ...(needLetterDigit
      ? [{ pattern: /^(?=.*\p{L})(?=.*\d).+$/u, message: t('auth:forgot.passwordLetterDigit') }]
      : []),
  ];

  const onFinish = async (values) => {
    if (submitting) return;
    setSubmitting(true);
    const formData = new FormData();

    // PlayerModel verilerini hazırla
    const playerModel = {
      playerName: values.name,
      playerSurname: values.lastName,
      userName: values.username,
      email: values.email,
      phoneNumber: toStoredPhone(values.phone), // isteğe bağlı
      password: values.password,
      address: values.address || '',
      city: values.city || null,
      favoriteClubId: values.favoriteClubId || null,
      // İsteğe bağlı alanlar: boşsa 0 (= belirtilmemiş; profil sayfaları 0'ı göstermez). Sunucu tam sayı bekler.
      size: optionalInt(values.size),
      weight: optionalInt(values.weight),
      age: optionalInt(values.age),
      matchNotificationPermission: values.matchNotificationPermission ? 1 : 0,
      userScore: 0,
      // KVKK: kullanım koşulları kabul edildi + aydınlatma metni okundu → güncel sürüm (docs/auth-api.md).
      // Aydınlatma bir rıza değil, bilgilendirmedir; sunucu tek bir termsVersion bekler.
      termsVersion: values.acceptTerms && values.noticeRead ? termsVersion : null,
      marketingConsent: Boolean(values.marketingConsent),
    };

    // PlayerModel'i FormData'ya ekle
    formData.append("playerModel", JSON.stringify(playerModel));

    try {
      // Fotoğrafı ekle (varsa) — kırpılmış fotoğraf tarayıcıda küçültülür (başarısız olursa orijinal gönderilir)
      if (fileList.length > 0) {
        formData.append("profilePicture", await prepareImage(fileList[0]));
      }
      // Kayıt yanıtı giriş yanıtıyla aynıdır (token + player, refresh çerezi) → doğrudan oturum açılır.
      // Davet linkinden gelindiyse useLoginFlow davete döndürür.
      const { data } = await api.post("/api/Players/SavePlayer", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (data?.token && data?.player) {
        finish(data, { successMessage: t('auth:register.success'), firstLogin: true });
        return;
      }
      // Eski sunucu / oturum açılamadı: giriş sayfasına
      message.success(t('auth:register.successLogin'));
      navigate("/login");
    } catch (err) {
      // Alan hataları ilgili alanın altına; genel mesaj bildirim olarak
      message.error(formErrorMessage(form, err, t('auth:register.failed'), { aliases: FIELD_ALIASES }));
    } finally {
      setSubmitting(false);
    }
  };

  // Kırpmadan önce tür/boyut kontrolü; uygun değilse kırpma penceresi açılmaz
  const beforeCrop = (file) => {
    const err = imageError(file);
    if (!err) return true;
    message.error(err);
    rejectedRef.current = file;
    return false;
  };

  const uploadProps = {
    onRemove: () => {
      setFileList([]);
    },
    beforeUpload: (file) => {
      if (file === rejectedRef.current) {
        rejectedRef.current = null;
        return Upload.LIST_IGNORE;
      }
      setFileList([file]);
      return false;
    },
    fileList,
  };

  return (
    <AuthShell
      wide
      title={<Trans i18nKey="auth:register.title" components={{ em: <em /> }} />}
      subtitle={t('auth:register.subtitle')}
    >
      <Form
        layout="vertical"
        form={form}
        name="register"
        className="mb-auth__form"
        onFinish={onFinish}
        scrollToFirstError
      >
        <h3 className="mb-auth__section"><span>01</span> {t('auth:register.sections.account')}</h3>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="username"
              label={t('auth:register.username')}
              rules={[{ required: true, message: t('auth:register.usernameRequired') }]}
            >
              <Input prefix={<UserOutlined />} placeholder={t('auth:register.usernamePlaceholder')} autoComplete="username" autoCapitalize="none" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="email"
              label={t('auth:register.email')}
              rules={[
                { type: "email", message: t('auth:register.emailInvalid') },
                { required: true, message: t('auth:register.emailRequired') },
              ]}
            >
              <Input prefix={<MailOutlined />} placeholder={t('auth:register.emailPlaceholder')} inputMode="email" autoComplete="email" autoCapitalize="none" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="password"
              label={t('auth:register.password')}
              rules={passwordRules}
              hasFeedback
            >
              <Input.Password prefix={<LockOutlined />} placeholder={t('auth:register.passwordPlaceholder')} autoComplete="new-password" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="confirm"
              label={t('auth:register.confirmPassword')}
              dependencies={["password"]}
              hasFeedback
              rules={[
                { required: true, message: t('auth:register.confirmPasswordRequired') },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(new Error(t('auth:register.passwordMismatch')));
                  },
                }),
              ]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder={t('auth:register.confirmPasswordPlaceholder')} autoComplete="new-password" />
            </Form.Item>
          </Col>
        </Row>

        <h3 className="mb-auth__section"><span>02</span> {t('auth:register.sections.personal')}</h3>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item
              name="name"
              label={t('auth:register.name')}
              tooltip={t('auth:register.nameTooltip')}
              rules={[
                { required: true, message: t('auth:register.nameRequired'), whitespace: true },
                { min: 3, message: t('auth:register.nameMin', { count: 3 }) },
              ]}
            >
              <Input prefix={<UserOutlined />} placeholder={t('auth:register.namePlaceholder')} autoComplete="given-name" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="lastName"
              label={t('auth:register.lastName')}
              rules={[{ required: true, message: t('auth:register.lastNameRequired') }]}
            >
              <Input prefix={<UserOutlined />} placeholder={t('auth:register.lastNamePlaceholder')} autoComplete="family-name" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="phone"
              label={t('auth:register.phone')}
              extra={t('auth:register.optional')}
              normalize={phoneDigits}
              rules={[phoneRule(t)]}
            >
              <Input
                addonBefore="0"
                style={{ width: "100%" }}
                maxLength={10}
                placeholder="5xx xxx xx xx"
                inputMode="tel"
                autoComplete="tel-national"
              />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item
              name="address"
              label={t('auth:register.address')}
              extra={t('auth:register.optional')}
            >
              <Input prefix={<HomeOutlined />} placeholder={t('auth:register.addressPlaceholder')} autoComplete="address-level2" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="city" label={t('auth:register.city')} extra={t('auth:register.cityHint')}>
              <Select allowClear showSearch filterOption={trFilter} options={provinceOptions()} placeholder={t('auth:register.cityPlaceholder')} />
            </Form.Item>
          </Col>
          {clubs?.length !== 0 && (
            <Col xs={24} md={12}>
              <Form.Item
                name="favoriteClubId"
                label={t('auth:register.favoriteClub')}
                tooltip={t('auth:register.favoriteClubInfo')}
                extra={t('auth:register.favoriteClubHint')}
              >
                <Select
                  allowClear
                  showSearch
                  loading={clubs === null}
                  filterOption={trFilter}
                  placeholder={t('auth:register.favoriteClubPlaceholder')}
                  options={(clubs || []).map((c) => ({ value: c.id, label: c.name, badge: c.badge }))}
                  optionRender={(o) => (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      {o.data.badge && <img src={`${o.data.badge}/tiny`} alt="" width={18} height={18} style={{ objectFit: 'contain' }} />}
                      {o.data.label}
                    </span>
                  )}
                />
              </Form.Item>
            </Col>
          )}
        </Row>

        <h3 className="mb-auth__section"><span>03</span> {t('auth:register.sections.physical')} <small>{t('auth:register.optionalShort')}</small></h3>
        <Row gutter={16}>
          <Col xs={24} sm={8}>
            <Form.Item
              name="size"
              label={t('auth:register.height')}
            >
              <Input prefix={<ColumnHeightOutlined />} placeholder={t('auth:register.heightPlaceholder')} inputMode="decimal" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item
              name="weight"
              label={t('auth:register.weight')}
            >
              <Input prefix={<DashboardOutlined />} placeholder={t('auth:register.weightPlaceholder')} inputMode="decimal" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={8}>
            <Form.Item
              name="age"
              label={t('auth:register.age')}
            >
              <Input prefix={<NumberOutlined />} placeholder={t('auth:register.agePlaceholder')} inputMode="numeric" />
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="profilePicture" label={t('auth:register.profilePicture')} rules={[{ required: false }]}>
              <ImageCrop variant="avatar" beforeCrop={beforeCrop}>
                <Upload {...uploadProps} accept={ACCEPTED_IMAGE_ACCEPT} maxCount={1}>
                  <Button icon={<UploadOutlined />} className="mb-auth__upload">{t('auth:register.uploadPhoto')}</Button>
                </Upload>
              </ImageCrop>
            </Form.Item>
          </Col>
          <Col xs={24} md={12}>
            <Form.Item name="matchNotificationPermission" valuePropName="checked" label={t('auth:register.notifications')}>
              <Checkbox className="mb-auth__check">{t('auth:register.matchNotificationPermission')}</Checkbox>
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="acceptTerms"
          valuePropName="checked"
          rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error(t('auth:terms.required')))) }]}
        >
          <Checkbox className="mb-auth__check">
            <Trans i18nKey="auth:terms.accept" components={{ a: <Link to="/terms" target="_blank" rel="noopener" /> }} />
          </Checkbox>
        </Form.Item>
        <Form.Item
          name="noticeRead"
          valuePropName="checked"
          rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error(t('auth:terms.noticeRequired')))) }]}
        >
          <Checkbox className="mb-auth__check">
            <Trans i18nKey="auth:terms.notice" components={{ a: <Link to="/terms#kvkk" target="_blank" rel="noopener" /> }} />
          </Checkbox>
        </Form.Item>
        <Form.Item name="marketingConsent" valuePropName="checked">
          <Checkbox className="mb-auth__check">{t('auth:terms.marketing')}</Checkbox>
        </Form.Item>

        <Form.Item className="mb-auth__submit">
          <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
            {t('auth:register.submit')}
          </Button>
        </Form.Item>
      </Form>
      <SocialLogin onSuccess={finish} />
      {termsModal}
      <p className="mb-auth__switch">
        {t('auth:register.haveAccount')} <Link to="/login" className="mb-auth__link">{t('auth:register.signIn')}</Link>
      </p>
    </AuthShell>
  );
};

export default RegisterForm;
