import debounce from 'lodash/debounce';

import { IconMinusCircleFill, IconPlusSquareOnSquare } from '@apple/react-sf-symbols'; import { RowEditableMode, useViewModes } from '@apple/sixlib'; import type { RefTableMethods } from '@apple/sixlib';

import { useNavigate } from '@reach/router';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';

import type { FieldData } from 'rc-field-form/lib/interface';

import type { PurchaseRequestItem } from '@Domains/PurchaseRequests'; import type { PageComponentProps } from '@Domains/Router'; import type { ShippingReceivingQuantities } from '@Domains/ShippingReceiving';

import { useBulkUpdateShipping } from '@Hooks/services/useBulkUpdateShipping';

import { useNavigation } from '@Hooks/useNavigation'; import { withNavigationContext } from '@Hooks/useNavigationContext'; import { useToggle } from '@Hooks/useToggle';

import { handleErrors } from '@Services/ErrorService';

import { removePathSegmentAndQueryParams } from '@Helpers/url/url';

import { DrawerSize } from '@Atoms/Drawer/Drawer.types'; import { Form } from '@Atoms/Form'; import Notification from '@Molecules/Notification'; import { SubmitDrawer } from '@Molecules/SubmitDrawer'; import type { DrawerButtonProps, SubmitDrawerProps } from '@Molecules/SubmitDrawer/SubmitDrawer.types'; import { Table as TableV3 } from '@Molecules/TableV3'; import ShipmentIndicator from '@Shared/ShipmentIndicator/ShipmentIndicator'; import type { RowModel, RowSelectionState } from '@tanstack/react-table';

import { DEFAULT_PARENT_ROW_HEIGHT } from '../../Constants'; import type { ShippingReceivingBulkEditType } from './BulkOptions'; import { useBulkOptions } from './BulkOptions'; import { type FormPurchaseShippingtItem } from './BulkShippingReceive.types'; import { useShippingReceivingColumns } from './ShippingReceivingColumns';

import { ActionContainer, IconWrapper, TableWrapper } from './FieldsBulkEditShippingReceiving.styles';

const FieldsBulkEditShippingReceiving = (props: PageComponentProps) => { const { children, location } = props; const navigate = useNavigate(); const [isOpen, , closeDrawer] = useToggle(true);

const { setURLParamsByObject } = useNavigation(); const tableRef = useRef<Nullable>(null);

const [selectedBuildStationIds, setSelectedBuildStationIds] = useState<Value[]>([]); const [shippingData, setShippingData] = useState<any[]>([]); const [selectedRows, setSelectedRows] = useState<any[]>([]); const [selectedBulkEditType, setSelectedBulkEditType] = useState<ShippingReceivingBulkEditType | undefined>(); const [copiedRows, setCopiedRows] = useState<Record<string, boolean>>({}); const [formValues, setFormValues] = useState({});

const selectedPR = useMemo<PurchaseRequestItem[]>(() => { const items = location?.state?.selectedPRItems; return Array.isArray(items) ? items : []; }, [location?.state?.selectedPRItems]);

const { fullscreenMode } = useViewModes();

const { t } = useTranslation(); const [formBulkShippingReceiving] = Form.useForm<{ rows: FormPurchaseShippingtItem[] }>();

const debouncedFunction = useMemo( () => debounce((values: any) => { setFormValues(values); setShippingData((prevData) => [...prevData]); }, 1000), [setFormValues, setShippingData] );

const debouncedUpdateShipmentIndicator = useCallback( Object.assign( (values: any) => { debouncedFunction(values); }, { cancel: () => debouncedFunction.cancel() } ), [debouncedFunction] );

useEffect(() => { return () => { debouncedUpdateShipmentIndicator.cancel(); }; }, [debouncedUpdateShipmentIndicator]);

useEffect(() => { const prItems: FormPurchaseShippingtItem[] = selectedPR.map((item: PurchaseRequestItem, key: Number) => { const destination = item.PRItem?.destinations?.at(0); return { destinationId: destination?.id, details: { qty: item.qty ?? 0, }, id: Number(key), itemName: item.PRItem?.name || '', }; });

setShippingData(prItems);

formBulkShippingReceiving.setFieldsValue({
  rows: prItems,
});
}, [selectedPR, formBulkShippingReceiving]);

const handleAfterOpenChange = (visible: boolean) => { if (!visible) { const newURL = removePathSegmentAndQueryParams('shippingreceiving'); navigate(newURL); } };

const getRowIndex = useCallback((val: { row: { index: number } }) => { return val.row.index; }, []);

const handleRowSelectionChange = (_: RowModel, rowSelection: RowSelectionState) => { const selectedRowIds = Object.keys(rowSelection)?.map((rowId) => rowId); setSelectedRows(selectedRowIds); };

const columns = useShippingReceivingColumns({ formBulkShippingReceiving, getRowIndex, });

const handleClickBulkEdit = useCallback((type: ShippingReceivingBulkEditType, handleClickCustomOptions?: (type: string) => void) => { handleClickCustomOptions?.(type); setSelectedBulkEditType(type); }, []);

const handleBulkEdit = useCallback( (editValues: any) => { if (!editValues || Object.keys(editValues).length === 0) return;

  setShippingData((prevData) => {
    return prevData.map((item) => {
      if (selectedBuildStationIds.includes(String(item.id))) {
        return {
          ...item,
          ...editValues,
        };
      }
      return item;
    });
  });

  tableRef?.current?.resetRowSelection?.();
  setSelectedRows([]);
  setSelectedBuildStationIds([]);
  setSelectedBulkEditType(undefined);
},
[selectedBuildStationIds]
);

const handleAddShipment = useCallback( (row: any) => { const rows = formBulkShippingReceiving.getFieldsValue().rows || {}; const keys = Object.keys(rows).map(Number); const newRowId = keys.length ? Math.max(...keys) + 1 : 1000; const newQty = Math.ceil(Number(row.qty) / 2) || 0;

  const newRow = {
    ...row,
    id: newRowId,
    originalRowId: row.id,
    qty: newQty,
  };

  const updatedOriginalRow = {
    ...row,
    qty: row.qty - newQty,
  };

  setShippingData((prevData) => {
    const newData = [...prevData];
    const originalRowIndex = newData.findIndex((item) => item.id === row.id);

    if (originalRowIndex !== -1) {
      newData[originalRowIndex] = updatedOriginalRow;

      newData.splice(originalRowIndex + 1, 0, newRow);
      return newData;
    }

    return prevData;
  });

  setCopiedRows((prev) => ({
    ...prev,
    [newRowId]: true,
  }));
},
[formBulkShippingReceiving]
);

const handleRemoveShipment = useCallback( (row: any) => { formBulkShippingReceiving.resetFields([['rows', row.id]]);

  setShippingData((prevData) => prevData.filter((item) => item.id !== row.id));
  setCopiedRows((prev) => {
    const updated = { ...prev };
    delete updated[row.id];
    return updated;
  });

  const formRows = formBulkShippingReceiving.getFieldsValue().rows ?? [];
  const updatedRows = formRows.filter((item) => item.id !== row.id);

  formBulkShippingReceiving.setFieldsValue({
    ...formBulkShippingReceiving.getFieldsValue(),
    rows: updatedRows,
  });
},
[formBulkShippingReceiving]
);

const renderActions = useCallback( (row: any) => { const _rowFormValues = formValues?.rows?.[row.id] || formBulkShippingReceiving.getFieldValue(['rows', row.id]);

  const allRelatedRows = shippingData.filter((item) => {
    const isOriginalRow = item.id === row.id;
    const isCopiedFromThisRow = copiedRows[item.id] && item.originalRowId === row.id;
    return isOriginalRow || isCopiedFromThisRow;
  });

  const allRelatedFormValues = allRelatedRows.map(
    (relatedRow) => formValues?.rows?.[relatedRow.id] || formBulkShippingReceiving.getFieldValue(['rows', relatedRow.id]) || {}
  );

  const totalShipped = allRelatedFormValues.reduce((sum, values) => sum + Number(values?.details?.qty || 0), 0);

  const totalReceived = allRelatedFormValues.reduce((sum, values) => sum + Number(values?.details?.qtyReceived || 0), 0);

  const totalShipments = allRelatedRows.length;

  const approvedShipments = allRelatedFormValues.filter((values) => values?.details?.okToPay).length;

  const initialOrdered = row.qty || Number(formValues?.details?.qty || 0);

  const quantities: ShippingReceivingQuantities = {
    ordered: initialOrdered,
    paymentsApproved: approvedShipments,
    received: totalReceived,
    shipments: totalShipments,
    shipped: totalShipped,
  };

  if (row.shippingReceiving) {
    quantities.ordered = row.shippingReceiving.ordered || initialOrdered;
  }

  const isCopiedRow = copiedRows[row.id];

  return (
    <ActionContainer>
      <ShipmentIndicator qtyMaxWidth="8rem" quantities={quantities} showTooltip useBlueColor />
      {isCopiedRow ? (
        <IconWrapper isRemove onClick={() => handleRemoveShipment(row)} title={t('Remove Shipment')}>
          <IconMinusCircleFill />
        </IconWrapper>
      ) : (
        <IconWrapper onClick={() => handleAddShipment(row)} title={t('Add Shipment')}>
          <IconPlusSquareOnSquare className="add_icon" />
        </IconWrapper>
      )}
    </ActionContainer>
  );
},
[handleAddShipment, handleRemoveShipment, copiedRows, t, formValues, formBulkShippingReceiving]
);

const columnManagerCellConfig = { justifyContent: () => 'space-between', leftContent: (row: any) => renderActions(row.original), size: 300, };

const bulkOptions = useBulkOptions({ handleBulkEdit, handleClickBulkEdit, selectedBulkEditType, selectedRows, setSelectedBulkEditType, });

const handleClose = useCallback(() => { closeDrawer(); }, [closeDrawer]); function mapFormValuesToShipmentPayload(formValue: any): any[] { if (!formValue?.rows) return [];

const formatDate = (dateStr: any): null | string => {
  if (!dateStr) return null;
  try {
    return new Date(dateStr).toISOString().split('T')[0]; // "YYYY-MM-DD"
  } catch {
    return null;
  }
};

return Object.entries(formValue.rows).map(([index, row]: [string, any]) => {
  const d = row.details || {};
  console.log('teste--1000', row);
  return {
    data: {
      destinationId: row.destinationId,
      details: {
        company: d.shippingCompany ?? null,
        date: formatDate(d.date),

        eta: formatDate(d.eta),
        qty: Number(d.qty) || 0,
        trackNumber: d.tracker ?? null,
        url: d.url ?? null,
      },
      payment: {
        approved: d.okToPay === true || d.okToPay === 'true',
        approvedBy: d.approvedBy?.value ? { dsId: d.approvedBy.value } : null,
        notes: d.paymentNotes ?? null,
      },
      receipt: {
        date: formatDate(d.dateReceived),
        notes: d.receivedNotes,
        qty: Number(d.qtyReceived) || 0,
        receivedBy: d.receivedBy ?? null,
        shouldNotifyDri: true,
      },
    },

    index: Number(index),
    method: 'POST',
  };
});
}

const handleSave = () => { const values = formBulkShippingReceiving.getFieldsValue();

console.log('Save button clicked - Form values:', values, mapFormValuesToShipmentPayload(values));
formBulkShippingReceiving.submit();
};

const { isLoading: isSaving, mutate: bulkUpdateShipping } = useBulkUpdateShipping({ onSuccess: () => { Notification.success(t('pages.purchase_request.shipping_receiving_drawer.labels.success_message')); closeDrawer(); }, });

const rightButtonList: DrawerButtonProps[] = [ { onClick: handleClose, text: t('general.buttons.cancel'), variant: 'secondary', }, { disabled: false, isLoading: isSaving, onClick: handleSave, text: 'Save', tooltip: '', variant: 'primary', }, ];

const title = useMemo(() => { return 'Bulk Shipping/Receiving Info'; }, []);

const drawerProps = { hasChildren: true, onClose: handleClose, rightButtonList, size: DrawerSize.XL, title, };

const submitDrawerProps: SubmitDrawerProps = { ...drawerProps, afterOpenChange: handleAfterOpenChange, isOpen, };

const onFinish = (values: any) => { try { const payload = mapFormValuesToShipmentPayload(values);

  bulkUpdateShipping(payload);
} catch (error) {
  handleErrors(error as any);
}
};

const handleFieldsChange = useCallback( (_changedFields: FieldData[]) => { const currentValues = formBulkShippingReceiving.getFieldsValue();

  debouncedUpdateShipmentIndicator(currentValues);
},
[debouncedUpdateShipmentIndicator, formBulkShippingReceiving]
); return ( <> <SubmitDrawer {...submitDrawerProps}> <Form form={formBulkShippingReceiving} onFieldsChange={handleFieldsChange} onFinish={onFinish} onValuesChange={(_changedValues, allValues) => { setFormValues(allValues); }} > <TableV3<any, any> bulkOptions={bulkOptions} columnManagerCellConfig={columnManagerCellConfig} columnPreferences={{ containerPortalId: 'purchase-request-shipping-receiving', onContainerPositionChange: fullscreenMode, }} columns={columns} customEmptyState={

{t('No shipping items available')}} data={shippingData} estimateRowSize={() => DEFAULT_PARENT_ROW_HEIGHT} fillContainer getRowEditableState={() => RowEditableMode.ENABLED_READONLY} getRowId={(row) => ${row.id}} hasNextPage={false} headerSizes={[70]} id="shippingReceivingTable" isLoading={false} onRowSelectionChange={handleRowSelectionChange} setURLParamsByObject={setURLParamsByObject} tableRef={tableRef} />
  {children}
</>
); };

export default withNavigationContext(FieldsBulkEditShippingReceiving);