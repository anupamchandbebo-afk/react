import { Button, DatePicker, Input } from 'antd';

import { CURRENT_BULK_ROW_ID, TableBulkControlQuantity } from '@apple/sixlib';
import type { BulkOptions } from '@apple/sixlib';

import { Controller } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { DRIStationTypes } from '@Configs/DRIStationTypes';
import { SR_CHAR_LENGTH } from '@Configs/general';

import { UserDriResource } from '@Domains/User';

import { SelectPerson } from '@Molecules/Fields/SelectPerson';
import { BulkContentContainer, BulkFieldContainer, BulkFieldsContainer } from '@Molecules/TableV3/Table.styles';
import { SelectBoolean } from '@Shared/SelectBoolean';

enum ShippingReceivingBulkEditType {
  EDIT = 'EDIT',
}

interface BulkOptionsProps {
  handleBulkEdit: (editValues: any) => void;
  handleClickBulkEdit: (type: ShippingReceivingBulkEditType, handleClickCustomOptions?: (type: string) => void) => void;
  selectedBulkEditType: ShippingReceivingBulkEditType | undefined;
  selectedRows: any[];
  setSelectedBulkEditType: (type: ShippingReceivingBulkEditType | undefined) => void;
}

const ShippingReceivingBulkAccessor = {
  APPROVER: 'payment.approvedBy',
  DATE_RECEIVED: 'dateReceived',
  DATE_SHIPPED: 'dateShipped',
  ETA: 'eta',
  NOTE_RECEIVED: 'receipt.notes',
  NOTES: 'payment.notes',
  OK_TO_PAY: 'payment.approved',
  QTY_RECEIVED: 'receipt.qty',
  RECEIVED_BY: 'receipt.receivedBy',
  SHIPPING_COMPANY: 'shippingCompany',
  TRACKER: 'tracker',
  URL: 'url',
};

export const useBulkOptions = ({
  handleBulkEdit,
  handleClickBulkEdit,
  selectedBulkEditType,
  selectedRows,
  setSelectedBulkEditType,
}: BulkOptionsProps): BulkOptions<any> => {
  const { t } = useTranslation();

  return {
    customEditableContent: ({ formMethods }) => {
      return {
        onCancel: () => {
          setSelectedBulkEditType(undefined);
        },
        onSave: () => {
          const allFormValues = formMethods ? formMethods?.watch(CURRENT_BULK_ROW_ID) ?? {} : {};

          if (!Object.keys(allFormValues).length) return;

          handleBulkEdit(allFormValues);
        },
        render: () => {
          if (!selectedBulkEditType) return <></>;

          const FIELDS_MAPPER = {
            [ShippingReceivingBulkEditType.EDIT]: () => {
              return (
                <BulkContentContainer $actionsSize={300}>
                  <TableBulkControlQuantity
                    isLoading={false}
                    rowsCount={selectedRows.length}
                    rowsSelectedText={t('general.item', { count: selectedRows.length })}
                    total={t('general.total')}
                  />

                  <BulkFieldsContainer>
                    <BulkFieldContainer $width={100}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.details.qty`}
                        render={({ field, fieldState }) => (
                          <>
                            <Input
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                              }}
                              placeholder={t('Qty Shipped')}
                              size="small"
                              status={fieldState.invalid ? 'error' : undefined}
                              type="number"
                            />
                            {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                          </>
                        )}
                        rules={{
                          validate: {
                            validQty: (value: any) => {
                              if (value && Number(value) <= 0) return t('messages.smaller_invalid_zero_value');
                              return true;
                            },
                          },
                        }}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={150}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_SHIPPED}`}
                        render={({ field, fieldState }) => (
                          <>
                            <DatePicker
                              {...field}
                              onChange={(date) => {
                                field.onChange(date);
                              }}
                              placeholder={t('Date Shipped')}
                              size="small"
                              status={fieldState.invalid ? 'error' : undefined}
                              style={{ width: 140 }}
                            />
                            {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                          </>
                        )}
                        rules={{
                          required: true,
                          validate: {
                            dateValidation: (value: any) => {
                              if (!value) return true;

                              const etaDate = formMethods?.getValues(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.ETA}`);
                              const receivedDate = formMethods?.getValues(
                                `${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_RECEIVED}`
                              );

                              const shippedDate = value?.$d instanceof Date ? value.$d : value instanceof Date ? value : new Date(value);

                              // Check if shipped date is later than received date
                              if (receivedDate) {
                                const receivedDateObj =
                                  receivedDate?.$d instanceof Date
                                    ? receivedDate.$d
                                    : receivedDate instanceof Date
                                    ? receivedDate
                                    : new Date(receivedDate);
                                if (shippedDate > receivedDateObj) {
                                  return 'Date Shipped cannot be later than Date Received';
                                }
                              }

                              // Check if shipped date is later than ETA
                              if (etaDate) {
                                const etaDateObj =
                                  etaDate?.$d instanceof Date ? etaDate.$d : etaDate instanceof Date ? etaDate : new Date(etaDate);
                                if (shippedDate > etaDateObj) {
                                  return 'Date Shipped cannot be later than ETA';
                                }
                              }

                              return true;
                            },
                          },
                        }}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={150}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.ETA}`}
                        render={({ field, fieldState }) => (
                          <>
                            <DatePicker
                              {...field}
                              onChange={(date) => {
                                field.onChange(date);
                              }}
                              placeholder={t('ETA')}
                              size="small"
                              status={fieldState.invalid ? 'error' : undefined}
                              style={{ width: 140 }}
                            />
                            {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                          </>
                        )}
                        rules={{
                          validate: {
                            afterShippedDate: (value: any) => {
                              if (!value) return true;

                              const shippedDate = formMethods?.getValues(
                                `${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_SHIPPED}`
                              );
                              if (!shippedDate) return true;

                              const etaDate = value?.$d instanceof Date ? value.$d : value instanceof Date ? value : new Date(value);
                              const shippedDateObj =
                                shippedDate?.$d instanceof Date
                                  ? shippedDate.$d
                                  : shippedDate instanceof Date
                                  ? shippedDate
                                  : new Date(shippedDate);

                              return etaDate >= shippedDateObj || 'ETA must be on or after Date Shipped';
                            },
                          },
                        }}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={150}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.TRACKER}`}
                        render={({ field }) => <Input {...field} placeholder={t('Tracker')} size="small" />}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={150}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.SHIPPING_COMPANY}`}
                        render={({ field }) => <Input {...field} placeholder={t('Shipping Company')} size="small" />}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={200}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.URL}`}
                        render={({ field }) => <Input {...field} placeholder={t('URL')} size="small" />}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={150}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_RECEIVED}`}
                        render={({ field, fieldState }) => {
                          // Watch values to trigger re-renders when they change
                          const dateShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_SHIPPED}`);
                          const qtyShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.details.qty`);

                          const isDisabled = !dateShipped || !qtyShipped || Number(qtyShipped) <= 0;

                          return (
                            <>
                              <DatePicker
                                {...field}
                                disabled={isDisabled}
                                onChange={(date) => {
                                  field.onChange(date);
                                }}
                                placeholder={t('Date received')}
                                size="small"
                                status={fieldState.invalid ? 'error' : undefined}
                                style={{ width: 140 }}
                              />
                              {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                            </>
                          );
                        }}
                        rules={{
                          validate: {
                            afterDates: (value: any) => {
                              if (!value) return true;

                              const shippedDate = formMethods?.getValues(
                                `${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_SHIPPED}`
                              );

                              const receivedDate = value?.$d instanceof Date ? value.$d : value instanceof Date ? value : new Date(value);

                              if (shippedDate) {
                                const shippedDateObj =
                                  shippedDate?.$d instanceof Date
                                    ? shippedDate.$d
                                    : shippedDate instanceof Date
                                    ? shippedDate
                                    : new Date(shippedDate);

                                if (receivedDate < shippedDateObj) {
                                  return 'Date Received must be on or after Date Shipped';
                                }
                              }

                              return true;
                            },
                          },
                        }}
                        shouldUnregister={false}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={100}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.QTY_RECEIVED}`}
                        render={({ field, fieldState }) => {
                          // Watch values to trigger re-renders when they change
                          const dateShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_SHIPPED}`);
                          const qtyShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.details.qty`);

                          const isDisabled = !dateShipped || !qtyShipped || Number(qtyShipped) <= 0;

                          return (
                            <>
                              <Input
                                {...field}
                                disabled={isDisabled}
                                onChange={(e) => {
                                  field.onChange(e);
                                }}
                                placeholder={t('Qty Received')}
                                size="small"
                                status={fieldState.invalid ? 'error' : undefined}
                                type="number"
                              />
                              {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                            </>
                          );
                        }}
                        rules={{
                          validate: {
                            validQty: (value: any) => {
                              if (value && Number(value) <= 0) {
                                return t('messages.smaller_invalid_zero_value');
                              }

                              return true;
                            },
                          },
                        }}
                        shouldUnregister={false}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={150}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.RECEIVED_BY}`}
                        render={({ field, fieldState }) => {
                          // Watch values to trigger re-renders when they change
                          const dateShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_SHIPPED}`);
                          const qtyShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.details.qty`);

                          const isDisabled = !dateShipped || !qtyShipped || Number(qtyShipped) <= 0;

                          return (
                            <>
                              <Input
                                {...field}
                                disabled={isDisabled}
                                maxLength={SR_CHAR_LENGTH}
                                onChange={(e) => {
                                  field.onChange(e);
                                }}
                                placeholder={t('Received By')}
                                size="small"
                                status={fieldState.invalid ? 'error' : undefined}
                              />
                              {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                            </>
                          );
                        }}
                        rules={{
                          validate: {
                            maxLength: (value: any) => {
                              if (value && value.length > SR_CHAR_LENGTH) {
                                return t('messages.max_length');
                              }
                              return true;
                            },
                          },
                        }}
                        shouldUnregister={false}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={200}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.NOTE_RECEIVED}`}
                        render={({ field }) => {
                          // Watch values to trigger re-renders when they change
                          const dateShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_SHIPPED}`);
                          const qtyShipped = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.details.qty`);

                          const isDisabled = !dateShipped || !qtyShipped || Number(qtyShipped) <= 0;

                          return (
                            <Input
                              {...field}
                              disabled={isDisabled}
                              maxLength={SR_CHAR_LENGTH}
                              onChange={(e) => {
                                field.onChange(e);
                              }}
                              placeholder={t('Notes (Received)')}
                              size="small"
                            />
                          );
                        }}
                        rules={{
                          validate: {
                            maxLength: (value: any) => {
                              if (value && value.length > SR_CHAR_LENGTH) {
                                return t('messages.max_length');
                              }
                              return true;
                            },
                          },
                        }}
                        shouldUnregister={false}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={120}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.OK_TO_PAY}`}
                        render={({ field, fieldState }) => {
                          // Watch values to trigger re-renders when they change
                          // Watch the actual receipt field names used in the bulk edit form
                          // Watch using the exact same paths as the Controller name attributes
                          const qtyReceived = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.QTY_RECEIVED}`);
                          const dateReceived = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_RECEIVED}`);
                          const receivedBy = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.RECEIVED_BY}`);

                          const isDisabled =
                            !qtyReceived || Number(qtyReceived) <= 0 || !dateReceived || !receivedBy || receivedBy.toString().trim() === '';

                          return (
                            <>
                              <SelectBoolean
                                {...field}
                                disabled={isDisabled}
                                onChange={(value: any) => {
                                  field.onChange(value);
                                  // Clear approver when Ok to Pay is set to false
                                  if (!value || value === 'false') {
                                    formMethods?.setValue(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.APPROVER}`, undefined);
                                  }
                                }}
                                placeholder={t('Ok to Pay')}
                                size="small"
                              />
                              {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                            </>
                          );
                        }}
                        shouldUnregister={false}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={180}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.APPROVER}`}
                        render={({ field, fieldState }) => {
                          // Watch values to trigger re-renders when they change
                          // Watch the actual receipt field names used in the bulk edit form
                          // Watch using the exact same paths as the Controller name attributes
                          const qtyReceived = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.QTY_RECEIVED}`);
                          const dateReceived = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_RECEIVED}`);
                          const receivedBy = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.RECEIVED_BY}`);
                          const okToPay = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.OK_TO_PAY}`);

                          const hasAllReceiptFields =
                            qtyReceived && Number(qtyReceived) > 0 && dateReceived && receivedBy && receivedBy.toString().trim() !== '';
                          const isOkToPayEnabled = okToPay === true || okToPay === 'true';

                          const isDisabled = !hasAllReceiptFields || !isOkToPayEnabled;

                          return (
                            <>
                              <SelectPerson
                                {...field}
                                disabled={isDisabled}
                                filter={{ resource: UserDriResource.PR, type: DRIStationTypes.APPLE }}
                                optionLabelProp="label"
                                placeholder={t('Approver')}
                                size="small"
                              />
                              {fieldState.error && <div style={{ color: 'red', fontSize: '12px' }}>{fieldState.error.message}</div>}
                            </>
                          );
                        }}
                        shouldUnregister={false}
                      />
                    </BulkFieldContainer>

                    <BulkFieldContainer $width={200}>
                      <Controller
                        control={formMethods?.control}
                        name={`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.NOTES}`}
                        render={({ field }) => {
                          // Watch values to trigger re-renders when they change
                          // Watch the actual receipt field names used in the bulk edit form
                          // Watch using the exact same paths as the Controller name attributes
                          const qtyReceived = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.QTY_RECEIVED}`);
                          const dateReceived = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.DATE_RECEIVED}`);
                          const receivedBy = formMethods?.watch(`${CURRENT_BULK_ROW_ID}.${ShippingReceivingBulkAccessor.RECEIVED_BY}`);

                          const isDisabled =
                            !qtyReceived || Number(qtyReceived) <= 0 || !dateReceived || !receivedBy || receivedBy.toString().trim() === '';

                          return (
                            <Input
                              {...field}
                              disabled={isDisabled}
                              maxLength={SR_CHAR_LENGTH}
                              placeholder={t('Notes (Payment)')}
                              size="small"
                            />
                          );
                        }}
                        rules={{
                          validate: {
                            maxLength: (value: any) => {
                              if (value && value.length > SR_CHAR_LENGTH) {
                                return t('messages.max_length');
                              }
                              return true;
                            },
                          },
                        }}
                      />
                    </BulkFieldContainer>
                  </BulkFieldsContainer>
                </BulkContentContainer>
              );
            },
          };

          const FieldsComponent = FIELDS_MAPPER[selectedBulkEditType];

          return <FieldsComponent />;
        },
      };
    },
    customOptions: () => {
      return [
        {
          render: (handleClickCustomOptions) => (
            <Button
              data-testid="bulk-edit-button"
              onClick={() => handleClickBulkEdit(ShippingReceivingBulkEditType.EDIT, handleClickCustomOptions)}
              style={{ marginRight: '10px' }}
              type="primary"
            >
              {t('pages.builds.form.edit')}
            </Button>
          ),
        },
      ];
    },
    customSelectedContent: () => {
      return (
        <TableBulkControlQuantity
          isLoading={false}
          rowsCount={selectedRows.length}
          rowsSelectedText={t('general.item', { count: selectedRows.length })}
          total={t('general.total')}
        />
      );
    },
    isLoadingSelection: false,
    shouldIgnoreCollapsedRow: false,
    shouldIgnoreFirstLevel: false,
  };
};

export { ShippingReceivingBulkEditType };