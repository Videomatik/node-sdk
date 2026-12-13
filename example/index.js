const VideomatikAPI = require('@videomatik/api');

const authenticateOnVideomatikAPI = () => new VideomatikAPI({
  apiKey: process.env.VIDEOMATIK_API_KEY,
});

const createVideoRequest = async (videomatikApi) => {
  const templateId = 'oferta-varejo-nujyuua';

  // Get a Template Custom JSON

  const customJSON = await videomatikApi.getTemplateCustomJSON(templateId, { getImageSizes: true });
  console.log('Template image count', customJSON.images?.length || 0);

  // Edit the Custom JSON
  customJSON.texts[4].value = 'change text';

  // Send to API
  return videomatikApi.createVideoRequest({
    templateId,
    customJSON,
    compositionId: 'feed',
    actions: [
      {
        type: 'webhook',
        url: 'http://localhost:3000/videoRequestCompleted',
      },
    ],
  });
};

const getVideoRequestStatus = async (videomatikApi, videoRequestId) => {
  const videoRequest = await videomatikApi.getOneVideoRequest(videoRequestId);
  console.log('Video request', videoRequest.id, videoRequest.renderJob?.state);
};

const listTemplateCompositions = async (videomatikApi) => {
  const templateId = 'oferta-varejo-nujyuua';
  // const templateId = 'template-na-s3-mrfrjes';
  const compositions = await videomatikApi.getTemplateCompositions(templateId);
  console.log('Available compositions', compositions.map((c) => c.id));
};

async function main() {
  // Authenticating
  const videomatikApi = authenticateOnVideomatikAPI();

  // List Template compositions
  await listTemplateCompositions(videomatikApi);

  // Listing requests
  // const videoRequests = await videomatikApi.listVideoRequests({ limit: 2, offset: 0 });

  // Creating new request
  const videoRequest = await createVideoRequest(videomatikApi);
  console.log('Video request', videoRequest.id, videoRequest.renderJob?.state);

  // Get request status
  const videoRequestId = videoRequest.id;
  await getVideoRequestStatus(videomatikApi, videoRequestId);
}

if (!process.env.VIDEOMATIK_API_KEY) {
  console.error('Set VIDEOMATIK_API_KEY before running this example.');
  process.exitCode = 1;
} else {
  main().catch((error) => {
    console.error('The video request failed.', error.response?.status || 'No HTTP response');
    process.exitCode = 1;
  });
}
