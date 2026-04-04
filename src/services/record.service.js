const recordRepository = require('../repositories/record.repository');
const {
	createRecordSchema,
	updateRecordSchema,
	recordIdSchema,
	listRecordsQuerySchema
} = require('../validations/record.validation');
const { ValidationError, NotFoundError } = require('../utils/errors');
const auditService = require('./audit.service');

const validateOrThrow = (schema, input, message) => {
	const parsed = schema.safeParse(input);
	if (!parsed.success) {
		const issues = parsed.error.issues.map((issue) => issue.message).join(', ');
		throw new ValidationError(issues || message);
	}
	return parsed.data;
};

const toResponse = (record) => ({
	id: record.id,
	createdBy: record.created_by,
	createdByName: record.created_by_name,
	amount: Number(record.amount),
	type: record.type,
	categoryId: record.category_id,
	categoryName: record.category_name,
	date: record.date,
	notes: record.notes,
	status: record.status,
	createdAt: record.created_at,
	updatedAt: record.updated_at
});

const createRecord = async (input, currentUser, ip) => {
	const payload = validateOrThrow(createRecordSchema, input, 'Invalid record payload');

	const category = await recordRepository.findCategoryById(payload.category_id);
	if (!category) {
		throw new ValidationError('Invalid category_id');
	}

	const created = await recordRepository.createRecord({
		createdBy: currentUser.id,
		amount: payload.amount,
		type: payload.type,
		categoryId: payload.category_id,
		date: payload.date,
		notes: payload.notes
	});

	const createdWithJoin = await recordRepository.findActiveRecordById(created.id);

	await auditService.logAction({
		userId: currentUser.id,
		action: 'CREATE',
		entity: 'financial_record',
		entityId: created.id,
		oldValue: null,
		newValue: createdWithJoin,
		ip
	});

	return toResponse(createdWithJoin);
};

const listRecords = async (query) => {
	const filters = validateOrThrow(
		listRecordsQuerySchema,
		query,
		'Invalid record filters'
	);

	const result = await recordRepository.listActiveRecords(filters);

	return {
		data: result.records.map(toResponse),
		metadata: {
			page: result.pagination.page,
			limit: result.pagination.limit,
			total: result.pagination.total,
			pages: result.pagination.totalPages
		}
	};
};

const getRecordById = async (id) => {
	const params = validateOrThrow(recordIdSchema, { id }, 'Invalid record id');
	const record = await recordRepository.findActiveRecordById(params.id);

	if (!record) {
		throw new NotFoundError('Record not found');
	}

	return toResponse(record);
};

const updateRecord = async (id, input, currentUser, ip) => {
	const params = validateOrThrow(recordIdSchema, { id }, 'Invalid record id');
	const patch = validateOrThrow(updateRecordSchema, input, 'Invalid update payload');

	const existing = await recordRepository.findActiveRecordById(params.id);
	if (!existing) {
		throw new NotFoundError('Record not found');
	}

	if (patch.category_id) {
		const category = await recordRepository.findCategoryById(patch.category_id);
		if (!category) {
			throw new ValidationError('Invalid category_id');
		}
	}

	const updated = await recordRepository.updateActiveRecord(params.id, {
		amount: patch.amount ?? Number(existing.amount),
		type: patch.type ?? existing.type,
		categoryId: patch.category_id ?? existing.category_id,
		date: patch.date ?? existing.date,
		notes: patch.notes !== undefined ? patch.notes : existing.notes
	});

	const updatedWithJoin = await recordRepository.findActiveRecordById(updated.id);

	await auditService.logAction({
		userId: currentUser.id,
		action: 'UPDATE',
		entity: 'financial_record',
		entityId: updated.id,
		oldValue: existing,
		newValue: updatedWithJoin,
		ip
	});

	return toResponse(updatedWithJoin);
};

const deleteRecord = async (id, currentUser, ip) => {
	const params = validateOrThrow(recordIdSchema, { id }, 'Invalid record id');
	const existing = await recordRepository.findActiveRecordById(params.id);

	if (!existing) {
		throw new NotFoundError('Record not found');
	}

	const deleted = await recordRepository.softDelete(params.id);

	await auditService.logAction({
		userId: currentUser.id,
		action: 'DELETE',
		entity: 'financial_record',
		entityId: deleted.id,
		oldValue: existing,
		newValue: deleted,
		ip
	});

	return {
		id: deleted.id,
		status: deleted.status,
		updatedAt: deleted.updated_at
	};
};

module.exports = {
	createRecord,
	listRecords,
	getRecordById,
	updateRecord,
	deleteRecord
};