import { DatePicker, Input } from 'antd';

import type { ColumnType } from '@apple/sixlib';

import { useTranslation } from 'react-i18next';

import i18next from 'i18next';

import { DRIStationTypes } from '@Configs/DRIStationTypes';
import { SR_CHAR_LENGTH } from '@Configs/general';

import { UserDriResource } from '@Domains/User';

import { FieldRule, useFormValidation } from '@Hooks/utils/form/useFormValidation';

import { ErrorMessage } from '@Atoms/Fields/ErrorMessage';
import { Form } from '@Atoms/Form';
import { SelectPerson } from '@Molecules/Fields/SelectPerson';
import { CellFormItemField } from '@Shared/CellFormItemField';
import { SelectBoolean } from '@Shared/SelectBoolean';

import type { PurchaseShippingtTable } from './BulkShippingReceive.types';
import { ShippingReceivingTableAccessor } from './BulkShippingReceive.types';

interface UseShippingReceivingColumnsProps {
  formBulkShippingReceiving: any;
  getRowIndex: (val: { row: { index: number } }) => number;
}

export const useShippingReceivingColumns = ({
  formBulkShippingReceiving,
  getRowIndex,
}: UseShippingReceivingColumnsProps): ColumnType<PurchaseShippingtTable, unknown>[] => {
  const { t } = useTranslation();
  const { getFieldRules } = useFormValidation({ showErrorAsComponent: false });

  return [
    {
      accessorFn: (row) => row.itemName,
      cell: ({ row: { original } }) => {
        return original.itemName;
      },
      header: () => t('general.item'),
      id: ShippingReceivingTableAccessor.ITEM_NAME,
      minSize: 400,
      size: 500,
      sticky: 'left' as const,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.qty,
      cell: (val) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'qty'];

        return (
          <>
            <Form.Item
              name={fieldName}
              rules={[
                ...getFieldRules({
                  customRules: () => ({
                    validator(_, value) {
                      if (!value || Number(value) > 0) return Promise.resolve();
                      return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.smaller_invalid_zero_value')}</ErrorMessage>);
                    },
                  }),
                  rules: [FieldRule.REQUIRED, FieldRule.INTEGER_MAX_LENGTH],
                }),
              ]}
            >
              <Input type="number" />
            </Form.Item>
            <Form.Item initialValue={val.row.original.destinationId} name={['rows', val.row.id, 'destinationId']} noStyle>
              <Input type="hidden" />
            </Form.Item>
          </>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.qty_shipped'),
      id: ShippingReceivingTableAccessor.QTY,
      minSize: 50,
      size: 120,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.date,
      cell: (val) => {
        const fieldName = ['rows', val.row.id, 'details', 'date'];
        return (
          <Form.Item
            dependencies={[
              ['rows', val.row.id, 'details', 'eta'],
              ['rows', val.row.id, 'details', 'dateReceived'],
            ]}
            name={fieldName}
            rules={[
              ...getFieldRules({ rules: [FieldRule.REQUIRED] }),
              {
                validator: async (_, value) => {
                  if (!value) return Promise.resolve();

                  const etaDate = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'eta']);
                  const receivedDate = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'dateReceived']);

                  const shippedDate = value?.$d instanceof Date ? value.$d : value instanceof Date ? value : new Date(value);

                  if (receivedDate) {
                    const receivedDateObj =
                      receivedDate?.$d instanceof Date
                        ? receivedDate.$d
                        : receivedDate instanceof Date
                        ? receivedDate
                        : new Date(receivedDate);
                    if (shippedDate > receivedDateObj) {
                      return Promise.reject(
                        <ErrorMessage invalid>
                          {i18next.t('pages.purchase_request.shipping_receiving_drawer.labels.later_received_date_error')}
                        </ErrorMessage>
                      );
                    }
                  }

                  if (etaDate) {
                    const etaDateObj = etaDate?.$d instanceof Date ? etaDate.$d : etaDate instanceof Date ? etaDate : new Date(etaDate);
                    if (shippedDate > etaDateObj) {
                      return Promise.reject(
                        <ErrorMessage invalid>
                          {i18next.t('pages.purchase_request.shipping_receiving_drawer.labels.later_eta_date_error')}
                        </ErrorMessage>
                      );
                    }
                  }

                  return Promise.resolve();
                },
              },
            ]}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => (
                <DatePicker
                  onChange={(v) => {
                    onChange?.(v);
                    formBulkShippingReceiving.validateFields([
                      ['rows', val.row.id, 'details', 'eta'],
                      ['rows', val.row.id, 'details', 'dateReceived'],
                    ]);
                  }}
                  value={value as any}
                />
              )}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.date_shipped'),
      id: ShippingReceivingTableAccessor.DATE_SHIPPED,
      minSize: 50,
      size: 120,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.eta,
      cell: (val: any) => {
        const fieldName = ['rows', val.row.id, 'details', 'eta'];

        return (
          <Form.Item
            dependencies={[['rows', val.row.id, 'details', 'date']]}
            name={fieldName}
            rules={[
              ...getFieldRules({ rules: [] }),
              {
                validator: (_, value) => {
                  if (!value) return Promise.resolve();

                  const shippedDate = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'date']);

                  const etaDate = value?.$d instanceof Date ? value.$d : value instanceof Date ? value : new Date(value);
                  const shippedDateObj =
                    shippedDate?.$d instanceof Date
                      ? shippedDate.$d
                      : shippedDate instanceof Date
                      ? shippedDate
                      : shippedDate
                      ? new Date(shippedDate)
                      : null;

                  if (shippedDateObj && etaDate && etaDate < shippedDateObj) {
                    return Promise.reject(
                      <ErrorMessage invalid>
                        {i18next.t('pages.purchase_request.shipping_receiving_drawer.labels.earlier_date_error')}
                      </ErrorMessage>
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => (
                <DatePicker
                  onChange={(v) => {
                    onChange?.(v);
                    formBulkShippingReceiving.validateFields([['rows', val.row.id, 'details', 'dateReceived']]);
                  }}
                  value={value as any}
                />
              )}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.eta'),
      id: 'eta',
      minSize: 80,
      size: 120,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.tracker,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'tracker'];

        return (
          <Form.Item
            name={fieldName}
            rules={getFieldRules({
              customRules: () => ({
                validator(_, value) {
                  if (!value) return Promise.resolve();
                  if (value.length > SR_CHAR_LENGTH) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.max_length')}</ErrorMessage>);
                  }
                  return Promise.resolve();
                },
              }),
              rules: [],
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => (
                <Input
                  maxLength={SR_CHAR_LENGTH}
                  onChange={(e) => {
                    onChange?.(e);
                  }}
                  style={{ width: '100%' }}
                  value={value as any}
                />
              )}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.tracking_number'),
      id: 'tracker',
      minSize: 50,
      size: 120,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.shippingCompany,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'shippingCompany'];

        return (
          <Form.Item
            name={fieldName}
            rules={getFieldRules({
              customRules: () => ({
                validator(_, value) {
                  if (!value) return Promise.resolve();
                  if (value.length > SR_CHAR_LENGTH) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.max_length')}</ErrorMessage>);
                  }
                  return Promise.resolve();
                },
              }),
              rules: [],
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => (
                <Input
                  maxLength={SR_CHAR_LENGTH}
                  onChange={(e) => {
                    onChange?.(e);
                  }}
                  style={{ width: '100%' }}
                  value={value as any}
                />
              )}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.shipping_company'),
      id: 'shippingCompany',
      minSize: 80,
      size: 120,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.url,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'url'];

        return (
          <Form.Item
            name={fieldName}
            rules={getFieldRules({
              customRules: () => ({
                validator(_, value) {
                  if (!value) return Promise.resolve();
                  if (value.length > SR_CHAR_LENGTH) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.max_length')}</ErrorMessage>);
                  }
                  return Promise.resolve();
                },
              }),
              rules: [],
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => (
                <Input
                  maxLength={SR_CHAR_LENGTH}
                  onChange={(e) => {
                    onChange?.(e);
                  }}
                  style={{ width: '100%' }}
                  value={value as any}
                />
              )}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.url'),
      id: 'url',
      minSize: 80,
      size: 150,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.dateReceived,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'dateReceived'];

        return (
          <Form.Item
            dependencies={[
              ['rows', val.row.id, 'details', 'date'],
              ['rows', val.row.id, 'details', 'qtyReceived'],
              ['rows', val.row.id, 'details', 'receivedBy'],
              ['rows', val.row.id, 'details', 'receivedNotes'],
            ]}
            name={fieldName}
            rules={[
              ...getFieldRules({
                rules: (() => {
                  const qtyReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qtyReceived']);
                  const receivedBy = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedBy']);
                  const receivedNotes = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedNotes']);

                  const hasAnyReceiptField = qtyReceived || receivedBy || receivedNotes;

                  return hasAnyReceiptField ? [FieldRule.REQUIRED] : [];
                })(),
              }),
              {
                validator: (_, value) => {
                  if (!value) return Promise.resolve();

                  const shippedDate = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'date']);

                  const receivedDate = value?.$d instanceof Date ? value.$d : value instanceof Date ? value : new Date(value);
                  const shippedDateObj =
                    shippedDate?.$d instanceof Date
                      ? shippedDate.$d
                      : shippedDate instanceof Date
                      ? shippedDate
                      : shippedDate
                      ? new Date(shippedDate)
                      : null;

                  if (shippedDateObj && receivedDate && receivedDate < shippedDateObj) {
                    return Promise.reject(
                      <ErrorMessage invalid>
                        {i18next.t('pages.purchase_request.shipping_receiving_drawer.labels.earlier_date_error')}
                      </ErrorMessage>
                    );
                  }

                  return Promise.resolve();
                },
              },
            ]}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => {
                const qtyShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qty']);
                const dateShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'date']);

                const areMandatoryFieldsOfDetailsSectionFilled = qtyShipped && dateShipped;

                const isDisabled = !areMandatoryFieldsOfDetailsSectionFilled;

                return (
                  <DatePicker
                    disabled={isDisabled}
                    onChange={(v) => {
                      onChange?.(v);
                      formBulkShippingReceiving.validateFields([
                        ['rows', val.row.id, 'details', 'okToPay'],
                        ['rows', val.row.id, 'details', 'approvedBy'],
                      ]);
                    }}
                    value={value as any}
                  />
                );
              }}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.date_received'),
      id: 'dateReceived',
      minSize: 80,
      size: 120,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.qtyReceived,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'qtyReceived'];

        return (
          <Form.Item
            dependencies={[
              ['rows', val.row.id, 'details', 'dateReceived'],
              ['rows', val.row.id, 'details', 'receivedBy'],
              ['rows', val.row.id, 'details', 'receivedNotes'],
            ]}
            name={fieldName}
            rules={getFieldRules({
              customRules: () => ({
                validator(_, value) {
                  const dateReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'dateReceived']);
                  const receivedBy = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedBy']);
                  const receivedNotes = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedNotes']);

                  const hasAnyReceiptField = dateReceived || receivedBy || receivedNotes || value;

                  if (hasAnyReceiptField && !value) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.required')}</ErrorMessage>);
                  }

                  if (!value) return Promise.resolve();

                  if (Number(value) <= 0) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.smaller_invalid_zero_value')}</ErrorMessage>);
                  }

                  const shippedQty = Number(formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qty']) ?? 0);
                  if (Number(value) > shippedQty) {
                    return Promise.reject(
                      <ErrorMessage invalid>
                        {i18next.t('pages.purchase_request.shipping_receiving_drawer.labels.greater_received_qty_than_shipped')}
                      </ErrorMessage>
                    );
                  }
                  return Promise.resolve();
                },
              }),
              rules: [FieldRule.INTEGER_MAX_LENGTH],
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => {
                const qtyShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qty']);
                const dateShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'date']);

                const areMandatoryFieldsOfDetailsSectionFilled = qtyShipped && dateShipped;

                const isDisabled = !areMandatoryFieldsOfDetailsSectionFilled;

                return (
                  <Input
                    disabled={isDisabled}
                    onChange={(e) => {
                      onChange?.(e);
                      formBulkShippingReceiving.validateFields([
                        ['rows', val.row.id, 'details', 'okToPay'],
                        ['rows', val.row.id, 'details', 'approvedBy'],
                      ]);
                    }}
                    style={{ width: '100%' }}
                    type="number"
                    value={value as any}
                  />
                );
              }}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.qty_received'),
      id: 'qtyReceived',
      minSize: 80,
      size: 120,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.receivedBy,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'receivedBy'];

        return (
          <Form.Item
            dependencies={[
              ['rows', val.row.id, 'details', 'qtyReceived'],
              ['rows', val.row.id, 'details', 'dateReceived'],
              ['rows', val.row.id, 'details', 'receivedNotes'],
            ]}
            name={fieldName}
            rules={getFieldRules({
              customRules: () => ({
                validator(_, value) {
                  const qtyReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qtyReceived']);
                  const dateReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'dateReceived']);
                  const receivedNotes = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedNotes']);

                  const hasAnyReceiptField = qtyReceived || dateReceived || receivedNotes || value;

                  if (hasAnyReceiptField && !value) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.required')}</ErrorMessage>);
                  }

                  if (!value) return Promise.resolve();

                  if (value.length > SR_CHAR_LENGTH) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.max_length')}</ErrorMessage>);
                  }

                  return Promise.resolve();
                },
              }),
              rules: [],
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => {
                const qtyShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qty']);
                const dateShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'date']);

                const areMandatoryFieldsOfDetailsSectionFilled = qtyShipped && dateShipped;

                const isDisabled = !areMandatoryFieldsOfDetailsSectionFilled;

                return (
                  <Input
                    disabled={isDisabled}
                    maxLength={SR_CHAR_LENGTH}
                    onChange={(e) => {
                      onChange?.(e);
                    }}
                    style={{ width: '100%' }}
                    value={value as any}
                  />
                );
              }}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.received_by'),
      id: 'receivedBy',
      minSize: 120,
      size: 160,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.receivedNotes,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'receivedNotes'];

        return (
          <Form.Item
            name={fieldName}
            rules={getFieldRules({
              customRules: () => ({
                validator(_, value) {
                  if (!value) return Promise.resolve();
                  if (value.length > SR_CHAR_LENGTH) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.max_length')}</ErrorMessage>);
                  }
                  return Promise.resolve();
                },
              }),
              rules: [],
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => {
                const qtyShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qty']);
                const dateShipped = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'date']);

                const areMandatoryFieldsOfDetailsSectionFilled = qtyShipped && dateShipped;

                const isDisabled = !areMandatoryFieldsOfDetailsSectionFilled;

                return (
                  <Input
                    disabled={isDisabled}
                    maxLength={SR_CHAR_LENGTH}
                    onChange={(e) => {
                      onChange?.(e);
                    }}
                    style={{ width: '100%' }}
                    value={value as any}
                  />
                );
              }}
            />
          </Form.Item>
        );
      },
      header: () => t('Note (Received)'),
      id: 'receivedNotes',
      minSize: 180,
      size: 220,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.okToPay,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'okToPay'];

        return (
          <Form.Item
            dependencies={[
              ['rows', val.row.id, 'details', 'qtyReceived'],
              ['rows', val.row.id, 'details', 'dateReceived'],
              ['rows', val.row.id, 'details', 'receivedBy'],
              ['rows', val.row.id, 'details', 'receivedNotes'],
            ]}
            name={fieldName}
            rules={getFieldRules({
              rules: (() => {
                const qtyReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qtyReceived']);
                const dateReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'dateReceived']);
                const receivedBy = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedBy']);
                const approvedBy = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'approvedBy']);
                const paymentNotes = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'paymentNotes']);

                const areMandatoryFieldsOfReceiptSectionFilled = qtyReceived && dateReceived && receivedBy;
                const anyPaymentFieldFilled = val.value || approvedBy || paymentNotes;

                return anyPaymentFieldFilled && areMandatoryFieldsOfReceiptSectionFilled ? [FieldRule.REQUIRED] : [];
              })(),
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => {
                const qtyReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qtyReceived']);
                const dateReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'dateReceived']);
                const receivedBy = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedBy']);

                const areMandatoryFieldsOfReceiptSectionFilled = qtyReceived && dateReceived && receivedBy;

                const isDisabled = !areMandatoryFieldsOfReceiptSectionFilled;

                return (
                  <div style={{ width: '100%' }}>
                    <SelectBoolean
                      disabled={isDisabled}
                      dropdownMatchSelectWidth={false}
                      getPopupContainer={() => document.body}
                      onChange={(v) => {
                        onChange?.(v);
                        if (!v || v === 'false') {
                          formBulkShippingReceiving.setFieldValue(['rows', val.row.id, 'details', 'approvedBy'], undefined);
                        }
                      }}
                      value={value as any}
                    />
                  </div>
                );
              }}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.ok_to_pay_lc'),
      id: 'okToPay',
      minSize: 120,
      size: 150,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => {
        return row.details?.approvedBy;
      },
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'approvedBy'];

        return (
          <Form.Item
            dependencies={[['rows', val.row.id, 'details', 'okToPay']]}
            name={fieldName}
            noStyle
            rules={getFieldRules({
              customRules: ({ getFieldValue }) => ({
                validator(_, value) {
                  const okToPay = getFieldValue(['rows', val.row.id, 'details', 'okToPay']);

                  if ((okToPay === true || okToPay === 'true') && !value) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.required')}</ErrorMessage>);
                  }
                  return Promise.resolve();
                },
              }),
              rules: (() => {
                const okToPay = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'okToPay']);
                return okToPay === true || okToPay === 'true' ? [FieldRule.REQUIRED] : [];
              })(),
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => {
                const qtyReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qtyReceived']);
                const dateReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'dateReceived']);
                const receivedBy = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedBy']);
                const okToPay = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'okToPay']);

                const areMandatoryFieldsOfReceiptSectionFilled = qtyReceived && dateReceived && receivedBy;

                const isDisabled = !areMandatoryFieldsOfReceiptSectionFilled || !(okToPay === true || okToPay === 'true');

                return (
                  <SelectPerson
                    className="personSelector"
                    disabled={isDisabled}
                    dropdownStyle={{ minWidth: 320 }}
                    filter={{ resource: UserDriResource.PR, type: DRIStationTypes.APPLE }}
                    getPopupContainer={(_triggerNode: any) => document.body}
                    onChange={(v) => {
                      onChange?.(v);
                    }}
                    optionLabelProp="label"
                    placement="bottomLeft"
                    value={value as any}
                  />
                );
              }}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.approver'),
      id: 'approver',
      minSize: 140,
      size: 180,
    },

    {
      accessorFn: (row: PurchaseShippingtTable) => row.details.paymentNotes,
      cell: (val: any) => {
        const _rowIndex = getRowIndex(val);
        const fieldName = ['rows', val.row.id, 'details', 'paymentNotes'];

        return (
          <Form.Item
            name={fieldName}
            rules={getFieldRules({
              customRules: () => ({
                validator(_, value) {
                  if (!value) return Promise.resolve();
                  if (value.length > SR_CHAR_LENGTH) {
                    return Promise.reject(<ErrorMessage invalid>{i18next.t('messages.max_length')}</ErrorMessage>);
                  }
                  return Promise.resolve();
                },
              }),
              rules: [],
            })}
          >
            <CellFormItemField
              form={formBulkShippingReceiving}
              name={fieldName}
              render={({ onChange, value }) => {
                const qtyReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'qtyReceived']);
                const dateReceived = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'dateReceived']);
                const receivedBy = formBulkShippingReceiving.getFieldValue(['rows', val.row.id, 'details', 'receivedBy']);

                const areMandatoryFieldsOfReceiptSectionFilled = qtyReceived && dateReceived && receivedBy;

                const isDisabled = !areMandatoryFieldsOfReceiptSectionFilled;

                return (
                  <Input
                    disabled={isDisabled}
                    maxLength={SR_CHAR_LENGTH}
                    onChange={(e) => {
                      onChange?.(e);
                    }}
                    style={{ width: '100%' }}
                    value={value as any}
                  />
                );
              }}
            />
          </Form.Item>
        );
      },
      header: () => t('pages.purchase_request.shipping_receiving_drawer.labels.notes'),
      id: 'paymentNotes',
      minSize: 200,
      size: 240,
    },
  ];
};