import {
  ContentBody,
  ContentHeader,
  ContentLayoutRoot,
  MainContentRoot,
  PreviewItem,
  PreviewSidebar,
  Stepper,
} from './ContentLayoutComponents';

export {
  ContentBody,
  ContentHeader,
  ContentLayoutRoot,
  MainContentRoot,
  PreviewItem,
  PreviewSidebar,
  Stepper,
};

export const MainContent = Object.assign(MainContentRoot, {
  Header: ContentHeader,
  Body: ContentBody,
});

export const ContentLayout = Object.assign(ContentLayoutRoot, {
  Stepper,
  MainContent,
  PreviewSidebar,
  PreviewItem,
});
