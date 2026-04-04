const sendSuccess = (res, data, message = 'Success', status = 200, metadata = null) => {
	const responseBody = { success: true, message, data };
	if (metadata) {
		responseBody.metadata = metadata;
	}
	return res.status(status).json(responseBody);
};

const sendError = (res, message, status = 500, details = null) => {
	return res.status(status).json({
		success: false,
		message,
		error: details
	});
};

module.exports = {
	sendSuccess,
	sendError
};